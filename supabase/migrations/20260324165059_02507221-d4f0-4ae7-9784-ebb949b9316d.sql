
-- Add unified document system columns to sales_documents
ALTER TABLE public.sales_documents 
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'private',
  ADD COLUMN IF NOT EXISTS admin_only boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contact_id uuid REFERENCES public.contacts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS description text;

-- Add index for common filters
CREATE INDEX IF NOT EXISTS idx_sales_documents_visibility ON public.sales_documents(user_id, visibility);
CREATE INDEX IF NOT EXISTS idx_sales_documents_admin ON public.sales_documents(admin_only) WHERE admin_only = true;
CREATE INDEX IF NOT EXISTS idx_sales_documents_deal ON public.sales_documents(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sales_documents_contact ON public.sales_documents(contact_id) WHERE contact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sales_documents_project ON public.sales_documents(project_id) WHERE project_id IS NOT NULL;
