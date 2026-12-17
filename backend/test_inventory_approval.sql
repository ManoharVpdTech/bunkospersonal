-- Run only on a disposable seeded schema after inventory_approval.sql.
\set ON_ERROR_STOP on
DO $$ BEGIN
    IF current_database() <> 'bunkos_inventory_test' THEN
        RAISE EXCEPTION 'Use a disposable bunkos_inventory_test database only';
    END IF;
END $$;
INSERT INTO fuel_inventory(id,station_id,tank_id,fuel_type,opening_stock,fuel_dispensed,adjustments,closing_stock,tank_capacity)
SELECT 'test',station_id,id,fuel_type,12000,111199,-96999,-196198,capacity FROM tanks WHERE id='tnk-01-01';
UPDATE dip_readings SET recorded_at=clock_timestamp() WHERE id='dip-01-01';
\set station stn-01
\set dip dip-01-01
\set reviewer tester
\ir reconcile_inventory.sql
DO $$
DECLARE q numeric;
BEGIN
    IF (SELECT closing_stock FROM fuel_inventory WHERE id='test') IS DISTINCT FROM 11960 THEN
        RAISE EXCEPTION 'incorrect reconciliation';
    END IF;
    FOREACH q IN ARRAY ARRAY[-11960.01,8040.01,0,-11960,20000] LOOP
        INSERT INTO inventory_adjustments(id,station_id,tank_id,fuel_type,adjustment_quantity,reason,requested_by)
        SELECT q::text,station_id,tank_id,fuel_type,q,'OTHER','tester' FROM fuel_inventory WHERE id='test';
        BEGIN
            PERFORM approve_inventory_adjustment(q::text,'tester',null);
            IF q NOT IN (-11960,20000) THEN RAISE EXCEPTION 'invalid approval' USING ERRCODE='22000'; END IF;
        EXCEPTION WHEN SQLSTATE 'P0001' THEN
            IF q IN (-11960,20000) THEN RAISE; END IF;
        END;
    END LOOP;
    BEGIN
        PERFORM approve_inventory_adjustment('20000','tester',null);
        RAISE EXCEPTION 'duplicate approval' USING ERRCODE='22000';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;
    END;
    IF (SELECT closing_stock FROM fuel_inventory WHERE id='test') <> 20000
       OR (SELECT count(*) FROM inventory_adjustments WHERE status='Pending') <> 3
       OR (SELECT count(*) FROM inventory_movements WHERE id LIKE 'mov-adj-%') <> 3
    THEN RAISE EXCEPTION 'incorrect final state'; END IF;
END $$;
