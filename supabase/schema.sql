-- Таблиця промокодів для застосунку «Код ресурсу»
CREATE TABLE IF NOT EXISTS public.promo_codes (
  code text PRIMARY KEY,
  is_active boolean NOT NULL DEFAULT true,
  max_uses integer,
  used_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Увімкнути Row Level Security (прямий доступ з клієнта закритий)
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

-- Безпечна функція перевірки та активації промокоду
CREATE OR REPLACE FUNCTION public.redeem_promo_code(input_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_code text;
  updated_code text;
BEGIN
  normalized_code := upper(trim(coalesce(input_code, '')));
  IF normalized_code = '' THEN
    RETURN false;
  END IF;

  UPDATE public.promo_codes
  SET used_count = used_count + 1
  WHERE code = normalized_code
    AND is_active = true
    AND (max_uses IS NULL OR used_count < max_uses)
  RETURNING code INTO updated_code;

  RETURN updated_code IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_promo_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_promo_code(text) TO anon;

-- Стартові промокоди (можна змінювати або додавати нові у Table Editor)
INSERT INTO public.promo_codes (code, is_active, max_uses)
VALUES
  ('ALLA7', true, NULL),
  ('RESURS2026', true, NULL),
  ('PRACTIKUM', true, NULL),
  ('KOD7', true, NULL)
ON CONFLICT (code) DO NOTHING;
