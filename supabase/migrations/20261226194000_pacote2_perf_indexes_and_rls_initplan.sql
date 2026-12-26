-- Pacote 2: remover índice duplicado, cobrir chaves estrangeiras e otimizar 6 políticas RLS (initplan)
DROP INDEX IF EXISTS public.idx_ia_hub_messages_created_at;

CREATE INDEX IF NOT EXISTS idx_android_captured_notif_device_id ON public.android_captured_notifications (device_id);
CREATE INDEX IF NOT EXISTS idx_android_device_locations_device_id ON public.android_device_locations (device_id);
CREATE INDEX IF NOT EXISTS idx_android_health_snapshots_device_id ON public.android_health_snapshots (device_id);
CREATE INDEX IF NOT EXISTS idx_android_pending_expenses_device_id ON public.android_pending_expenses (device_id);
CREATE INDEX IF NOT EXISTS idx_finance_pluggy_accounts_item_id ON public.finance_pluggy_accounts (item_id);
CREATE INDEX IF NOT EXISTS idx_finance_pluggy_tx_account_id ON public.finance_pluggy_transactions (account_id);
CREATE INDEX IF NOT EXISTS idx_finance_pluggy_tx_item_id ON public.finance_pluggy_transactions (item_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_agent_status_task_id ON public.ia_hub_agent_status (current_task_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_approvals_task_id ON public.ia_hub_approvals (task_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_decisions_supersedes_id ON public.ia_hub_decisions (supersedes_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_decisions_task_id ON public.ia_hub_decisions (task_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_messages_parent_id ON public.ia_hub_messages (parent_message_id);
CREATE INDEX IF NOT EXISTS idx_ia_hub_messages_task_id ON public.ia_hub_messages (task_id);
CREATE INDEX IF NOT EXISTS idx_internship_pipeline_user_id ON public.internship_pipeline (user_id);
CREATE INDEX IF NOT EXISTS idx_personal_notif_log_job_id ON public.personal_notification_log (job_id);
CREATE INDEX IF NOT EXISTS idx_study_focus_sessions_user_id ON public.study_focus_sessions (user_id);

DROP POLICY IF EXISTS "Users can manage own aac courses" ON public.aac_courses;
CREATE POLICY "Users can manage own aac courses" ON public.aac_courses
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can manage own cebas dossier" ON public.cebas_dossier_items;
CREATE POLICY "Users can manage own cebas dossier" ON public.cebas_dossier_items
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can manage own day focus adjustments" ON public.day_focus_adjustments;
CREATE POLICY "Users can manage own day focus adjustments" ON public.day_focus_adjustments
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can manage own event checklists" ON public.event_checklists;
CREATE POLICY "Users can manage own event checklists" ON public.event_checklists
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can manage own internship pipeline" ON public.internship_pipeline;
CREATE POLICY "Users can manage own internship pipeline" ON public.internship_pipeline
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can manage own focus sessions" ON public.study_focus_sessions;
CREATE POLICY "Users can manage own focus sessions" ON public.study_focus_sessions
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
