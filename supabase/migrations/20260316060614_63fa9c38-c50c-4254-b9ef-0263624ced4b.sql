
-- Remove duplicate creator_reports, keeping only the earliest completed row per influencer_number.
-- For influencers with no completed report, keep the earliest row of any status.
DELETE FROM public.creator_reports
WHERE id NOT IN (
  SELECT DISTINCT ON (influencer_number, user_id) id
  FROM public.creator_reports
  ORDER BY influencer_number, user_id,
    CASE WHEN status = 'completed' THEN 0 WHEN status = 'processing' THEN 1 ELSE 2 END,
    created_at ASC
);
