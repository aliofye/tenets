# Drizzle

- **To change the database**, edit the schema and run `drizzle-kit generate`, which writes the migration. Commit both.
- **Never write, edit, format or delete a migration by hand.** One that is out has run on real databases, and a changed one never runs again there: fix a mistake with a new migration.
