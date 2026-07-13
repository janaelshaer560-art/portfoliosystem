# portfoliosystem

This project is a simple customer tracking app with follow-up stages.

## Supabase integration

1. Create a Supabase project at https://app.supabase.com.
2. Run `supabase_schema.sql` in the SQL editor.
3. Copy your `API URL` and `anon key` into `supabase_client.example.js`.
4. Install the Supabase extension in Visual Studio Code.
5. Connect the extension to your Supabase project and run the SQL schema from VS Code.
6. Use Supabase JS in your app to connect and sync the `clients` table.

## Database structure

The `clients` table includes:
- `id`
- `name`
- `phone`
- `note`
- `portfolio_date`
- `finish_date`
- `portfolio_group`
- `den_group`
- `created_at`
- `updated_at`

## Notes
- Do not commit secret keys or service role keys.
- Use `anon key` only in frontend code.
