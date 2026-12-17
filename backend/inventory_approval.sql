-- Apply after schema.sql, before deploying the inventory router.
-- Only the backend service role may execute this function.
CREATE OR REPLACE FUNCTION public.approve_inventory_adjustment(
    request_id text, reviewer text, review_note text
) RETURNS SETOF public.inventory_adjustments
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
    a inventory_adjustments%ROWTYPE;
    t tanks%ROWTYPE;
    i fuel_inventory%ROWTYPE;
    balance numeric;
    pct numeric;
BEGIN
    SELECT * INTO a FROM inventory_adjustments WHERE id = request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Adjustment request not found.' USING ERRCODE = 'P0002';
    END IF;
    IF a.status <> 'Pending' OR nullif(trim(reviewer), '') IS NULL THEN
        RAISE EXCEPTION 'A pending adjustment and reviewer are required.';
    END IF;
    SELECT * INTO STRICT t FROM tanks WHERE id = a.tank_id AND station_id = a.station_id FOR SHARE;
    SELECT * INTO STRICT i FROM fuel_inventory WHERE tank_id = t.id AND station_id = a.station_id FOR UPDATE;
    IF t.capacity IS NULL OR NOT (t.capacity > 0 AND t.capacity < 'Infinity'::numeric)
       OR i.tank_capacity <> t.capacity OR i.fuel_type IS DISTINCT FROM t.fuel_type
       OR a.fuel_type IS DISTINCT FROM t.fuel_type THEN
        RAISE EXCEPTION 'Check tank capacity and fuel type before approval.';
    END IF;
    balance := i.opening_stock + i.fuel_received - i.fuel_dispensed + i.adjustments + a.adjustment_quantity;
    IF a.adjustment_quantity = 0 OR NOT (balance BETWEEN 0 AND t.capacity) THEN
        RAISE EXCEPTION 'Adjustment would leave % L outside the allowed range 0 to % L, or has zero quantity.', balance, t.capacity;
    END IF;
    pct := round(100 * balance / t.capacity, 2);
    UPDATE fuel_inventory SET adjustments = adjustments + a.adjustment_quantity,
        closing_stock = balance, available_capacity = t.capacity - balance,
        stock_level_percentage = pct, stock_status = CASE
            WHEN t.operating_status <> 'Open' THEN 'Unavailable'
            WHEN pct <= 15 THEN 'Critical' WHEN pct <= 30 THEN 'Low' ELSE 'Normal' END,
        last_updated_at = now(), updated_at = now()
    WHERE id = i.id;
    INSERT INTO inventory_movements (id, station_id, tank_id, fuel_type, movement_type,
        quantity, reference_type, reference_id, reason, notes, recorded_by, status)
    VALUES ('mov-adj-' || a.id, a.station_id, t.id, a.fuel_type, 'ADJUSTMENT',
        a.adjustment_quantity, 'MANUAL_ADJUSTMENT', a.id, a.reason || ': ' || a.notes,
        coalesce(review_note, 'Approved physical stock adjustment'), reviewer, 'Approved');
    RETURN QUERY UPDATE inventory_adjustments SET status = 'Approved', reviewed_by = reviewer,
        reviewed_at = now(), review_notes = review_note WHERE id = a.id RETURNING *;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.approve_inventory_adjustment(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_inventory_adjustment(text,text,text) TO service_role;
