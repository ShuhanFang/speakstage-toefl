alter table public.attempts
  add column if not exists transcript text,
  add column if not exists duration_seconds numeric(7,2),
  add column if not exists evaluation_method text;

comment on column public.attempts.transcript is 'Browser or server speech-recognition transcript when available';
comment on column public.attempts.evaluation_method is 'speech-recognition, server-transcription, or recording-only';
