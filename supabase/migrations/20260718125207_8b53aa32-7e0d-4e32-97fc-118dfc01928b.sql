
CREATE POLICY "Deny all client access to rate_limit_logs" ON public.rate_limit_logs AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "Deny all client access to otp_verifications" ON public.otp_verifications AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
