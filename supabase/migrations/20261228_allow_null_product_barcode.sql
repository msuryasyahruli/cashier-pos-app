-- Match the optional barcode field used by the application.
ALTER TABLE public.products ALTER COLUMN barcode DROP NOT NULL;