
-- Add invite_code column to waitlist for private release gating
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS invite_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(4), 'hex');
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS used_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.waitlist ADD COLUMN IF NOT EXISTS used_by UUID;

-- Allow anon to check invite codes (for signup validation)
CREATE POLICY "anon_check_invites" ON public.waitlist FOR SELECT TO anon USING (true);
CREATE POLICY "anon_update_used" ON public.waitlist FOR UPDATE TO anon USING (true) WITH CHECK (true);
