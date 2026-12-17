-- Run with psql -v station=... for a read-only audit.
-- To apply one confirmed current physical dip, also supply -v dip=... -v reviewer=...
-- Stop station activity while confirming the reading and applying the correction.
\set ON_ERROR_STOP on
SELECT t.tank_number, i.tank_id, i.closing_stock AS stored_l,
       i.opening_stock+i.fuel_received-i.fuel_dispensed+i.adjustments AS calculated_l,
       t.capacity, d.id AS latest_dip, d.recorded_at, d.measured_volume_litres
FROM tanks t LEFT JOIN fuel_inventory i ON i.tank_id=t.id
LEFT JOIN LATERAL (SELECT * FROM dip_readings
    WHERE station_id=t.station_id AND tank_id=t.id ORDER BY recorded_at DESC LIMIT 1) d ON true
WHERE t.station_id=:'station' ORDER BY t.tank_number;
\if :{?dip}
BEGIN;
CREATE TEMP TABLE correction_input ON COMMIT DROP AS
SELECT :'station' AS station, :'dip' AS dip, :'reviewer' AS reviewer;
DO $$
DECLARE
    c correction_input%ROWTYPE;
    d dip_readings%ROWTYPE;
    i fuel_inventory%ROWTYPE;
    delta numeric;
    req text;
BEGIN
    SELECT * INTO STRICT c FROM correction_input;
    SELECT * INTO STRICT d FROM dip_readings WHERE station_id=c.station AND id=c.dip FOR SHARE;
    SELECT * INTO STRICT i FROM fuel_inventory WHERE station_id=c.station AND tank_id=d.tank_id FOR UPDATE;
    IF d.recorded_at < greatest(i.updated_at, i.last_updated_at) OR d.recorded_at > now()
       OR d.fuel_type IS DISTINCT FROM i.fuel_type
       OR EXISTS (SELECT FROM dip_readings WHERE tank_id=i.tank_id AND id<>d.id AND recorded_at>=d.recorded_at)
       OR EXISTS (SELECT FROM inventory_movements WHERE tank_id=i.tank_id AND recorded_at>d.recorded_at)
    THEN RAISE EXCEPTION 'Obtain a fresh matching physical dip before reconciling.'; END IF;
    delta := d.measured_volume_litres - (i.opening_stock+i.fuel_received-i.fuel_dispensed+i.adjustments);
    IF delta = 0 THEN
        IF i.closing_stock <> d.measured_volume_litres THEN
            RAISE EXCEPTION 'Stored closing differs from ledger. Review derived fields separately.';
        END IF;
        RETURN;
    END IF;
    req := 'reconcile-dip-' || d.id;
    INSERT INTO inventory_adjustments(id,station_id,tank_id,fuel_type,adjustment_quantity,reason,notes,requested_by)
    VALUES(req,c.station,i.tank_id,i.fuel_type,delta,'OTHER',
           format('Confirmed dip %s: %s L, previous stored stock %s L', d.id,d.measured_volume_litres,i.closing_stock),c.reviewer);
    PERFORM approve_inventory_adjustment(req,c.reviewer,'Physical stock reconciliation');
    IF NOT EXISTS (SELECT FROM fuel_inventory WHERE id=i.id AND closing_stock=d.measured_volume_litres)
    THEN RAISE EXCEPTION 'Reconciliation failed.'; END IF;
END $$;
COMMIT;
\endif
