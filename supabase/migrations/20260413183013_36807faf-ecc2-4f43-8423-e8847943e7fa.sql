-- Fix the SECURITY DEFINER view warning by making it SECURITY INVOKER
ALTER VIEW public.agent_credentials_safe SET (security_invoker = on);