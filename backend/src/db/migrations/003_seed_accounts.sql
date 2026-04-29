-- 003_seed_accounts.sql

INSERT INTO accounts (name, bank, account_type, balance) VALUES
  ('Nubank Conta',   'nubank',  'checking', 0),
  ('Nubank Crédito', 'nubank',  'credit',   0),
  ('Inter Conta',    'inter',   'checking', 0),
  ('PicPay',         'picpay',  'checking', 0);
