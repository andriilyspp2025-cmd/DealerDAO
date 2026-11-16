-- Optional cleanup ONLY if an earlier version of 0011 installed this helper.
-- Removes the callable helper; does not modify or reverse any financial balances.
DROP FUNCTION IF EXISTS public.seed_sandbox_room_bankrolls();
