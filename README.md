# ShopSukiNiNovie account management

ShopSukiNiNovie is a React storefront with a PHP 8.2 and MySQL backend for XAMPP. Customer accounts and shopping data remain in the existing MySQL database. The account-management install adds roles, account status, permission assignments, a system activity log, and website settings without deleting existing customer or order records.

## Run on XAMPP

1. Start **MySQL** in the XAMPP Control Panel.
2. Open Command Prompt in this project folder.
3. Run `npm install` once.
4. Copy `.env.example` to `.env` and update the MySQL credentials if needed. Standard XAMPP defaults are `127.0.0.1:3306`, user `root`, blank password, database `shopsuki_db`.
5. For a **fresh, empty database only**, import `database/shopsuki.sql` in phpMyAdmin first. Do not import it over the existing database; the current database already has the storefront tables and data.
6. Run the non-destructive schema and account setup:

   ```bat
   npm run db:setup
   ```

7. Import the existing grocery catalog into MySQL:

   ```bat
   npm run db:import-products
   ```

8. Start the site and PHP API together:

   ```bat
   npm run dev
   ```

9. Open **http://localhost:5180**. Keep the terminal open; Ctrl+C stops both services. `npm install` is the correct package command.

The frontend uses port 5180 and PHP uses 5182. If `EADDRINUSE` appears, close the older app terminal or stop the process using the port, then run `npm run dev` again. `PHP_CLI`, `PHP_API_PORT`, and `VITE_PORT` can be set in `.env` if your XAMPP path or ports differ.

## Initial accounts

The first `npm run db:setup` creates exactly 23 bootstrap accounts in addition to any existing users: one Super Admin, two Admins, and 20 testing Customers. A database marker prevents later setup runs from duplicating these accounts. Public customer registration remains open with no 20-customer cap and always assigns the customer role.

Each bootstrap account gets a cryptographically random one-time password and must change it at first sign-in. Setup writes the one-time credentials to `private/initial-account-credentials.txt`, outside the public web directory; the `private/` directory is ignored by Git and excluded from the project ZIP. Save the credentials securely and delete that file after use. The credentials are never rendered on website pages. If setup reports that the accounts already exist, it will not reset their passwords or display credentials again.

If this is a fresh installation, use the Super Admin credentials from that private file. The test customer emails are `customer01@shopsuki.test` through `customer20@shopsuki.test`; each temporary password is in the same file.

## Login portals

- Customers: `http://localhost:5180/login.php` (the storefront also uses `/sign-in` and `/create-account`)
- Admin: `http://localhost:5180/admin/login.php`
- Super Admin: `http://localhost:5180/superadmin/login.php`

The dashboard pages require a valid PHP session and verify the role server-side. An Admin account cannot access Super Admin APIs. Initial account passwords are hashed with `password_hash()`, checked with `password_verify()`, and sessions regenerate after sign-in.

## Roles and permissions

- **Super Admin:** full access to users, Admin accounts and permissions, products, categories, stock, orders, activity logs, and website settings. Only this role can create additional Admin accounts or change account status/permissions.
- **Product Admin:** product and category management plus inventory. This includes adding, editing, and deleting products, changing prices, and setting stock levels.
- **Orders Admin:** orders, delivery/customer details, order status updates, and customer account viewing.
- **Customer:** public registration, product browsing, cart, wishlist, checkout, order history, and profile management.

Admin actions are written to `admin_activity_logs`. User deactivation is a reversible status change; it preserves orders and account history. The final active Super Admin cannot deactivate themself or be removed as the last Super Admin.

## Quick checks

- Visit `http://localhost:5180/api/health.php`; it should report the PHP backend and MySQL database as healthy.
- Sign in with a bootstrap account from the private credentials file. The first sign-in must require a password change.
- Product Admin should have Products & inventory and Categories, but no Orders section.
- Orders Admin should have Orders and Customers, but no Products & inventory section.
- Super Admin should have user/admin management, products, orders, activity, and settings.

## Database

`database/shopsuki.sql` describes a fresh-install schema. For an existing ShopSuki database, run `npm run db:setup`; its migration adds `full_name`, hashed `password`, role/status, password-rotation, permission, activity, and settings fields/tables while preserving legacy `name` and `password_hash` columns for compatibility. Password columns contain password hashes, never plaintext. The PHP code synchronizes both legacy and new name/hash columns.

The products feed contains availability but no real inventory count. Imported available products start with stock 1; set accurate counts in Products & inventory before accepting live orders. Checkout supports Cash on Delivery only; there is no online payment gateway.

## Customer order history

Checkout saves the authenticated customer ID, delivery/payment details, order totals, and purchased item snapshots to the existing `orders` and `order_items` tables. My Orders reads only rows for the current customer, shows item images and a status progress tracker, and polls for Admin status changes every 12 seconds while the page is open. The order details view includes status history. Admin order statuses are Pending, Confirmed, Preparing, Ready for Delivery, Out for Delivery, Delivered, and Cancelled.
## API and access checks

Customer endpoints are under `/api/*.php`; protected staff APIs are under `/api/admin/*.php`. Staff APIs enforce role, permission, active account status, password rotation, and CSRF on the server. Product Admin cannot manage orders, and Orders Admin cannot manage products, and public registration cannot grant an elevated role.

The account schema uses `full_name` and a `password` field that stores a PHP password hash, plus `role`, `status`, `created_at`, and `updated_at`. Existing `name` and `password_hash` fields remain synchronized to preserve current app and database relationships.
