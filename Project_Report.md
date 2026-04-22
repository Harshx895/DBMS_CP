# NexGenWMS — Enterprise Warehouse Management System

_Date: April 19, 2026_

---

## 1. Title (Contributor: )

NexGenWMS — Enterprise Warehouse Management System

A full‑stack, decoupled web application for managing warehouse operations including inventory tracking, order processing (inbound/outbound), employee management, and real‑time analytics.

---

## 2. Group member details (Contributor: )

| RollNo | PRNO | Name | Batch |
|---|---|---|---|
| _Fill_ | _Fill_ | _Fill_ | _Fill_ |
| _Fill_ | _Fill_ | _Fill_ | _Fill_ |
| _Fill_ | _Fill_ | _Fill_ | _Fill_ |
| _Fill_ | _Fill_ | _Fill_ | _Fill_ |

---

## 3. EER diagram (Contributor: )

- Pre-normalized EER diagram: [pre_normalized_eer.xml](pre_normalized_eer.xml)
- Post-normalized (3NF) EER diagram: [post_normalized_eer.xml](post_normalized_eer.xml)

Note: For a visual PNG/SVG export, open the draw.io / diagrams.net XML files above and export an image to include here.

---

## 4. Special attributes / Keys used in every ER (Contributor: )

Summary of core tables and keys:

- **Category**
  - PK: `Category_ID` (AUTO_INCREMENT)
  - Unique: `Cat_Name`

- **Product**
  - PK: `Product_ID`
  - FKs: `Category_ID` → `Category(Category_ID)` (ON DELETE SET NULL)
  - Special: `Unit_Price` (CHECK > 0), `Reorder_Lvl` (CHECK >= 0)

- **Employee**
  - PK: `Emp_ID`
  - Unique: `Email`
  - Special: `Password_Hash`, `Password_Plain` (demo), `DOB`, `Salary` (CHECK >= 0)

- **Emp_Phone** (weak / multivalued attribute)
  - Composite PK: (`Emp_ID`, `Phone_No`)
  - FK: `Emp_ID` → `Employee(Emp_ID)` (ON DELETE CASCADE)

- **Manager** / **Worker** (ISA specialization)
  - PK/FK: `Emp_ID` referencing `Employee.Emp_ID`
  - Manager: `Bonus_Pct`
  - Worker: `Shift`

- **Warehouse**
  - PK: `Whs_ID`
  - FK: `Manager_ID` → `Manager(Emp_ID)` (UNIQUE, ON DELETE SET NULL)

- **Inventory** (associative entity for Warehouse × Product)
  - Composite PK: (`Whs_ID`, `Product_ID`)
  - FK: `Whs_ID` → `Warehouse`, `Product_ID` → `Product` (ON DELETE CASCADE)

- **Supplier**
  - PK: `Sup_ID`
  - Unique: `Email`

- **Customer**
  - PK: `Cust_ID`

- **Orders**
  - PK: `Order_ID`
  - `Order_Type` ENUM('INBOUND','OUTBOUND') — discriminator
  - FK: `Supplier_ID` or `Customer_ID` depending on Order_Type (ON DELETE SET NULL)

- **Order_Item** (weak entity / order details)
  - PK: `Item_ID`
  - FK: `Order_ID` → `Orders`, `Product_ID` → `Product` (ON DELETE CASCADE)

Indexes:

- `idx_emp_email` on `Employee(Email)`
- `idx_prod_name` on `Product(Product_Name)`

---

## 5. Normalization form used with justification (Contributor: )

Target normalization: **Third Normal Form (3NF)**. Summary of reasoning:

- UNF → 1NF: Multivalued attributes (e.g., Employee.Phone) were moved into `Emp_Phone` (composite PK) to ensure atomicity.
- 1NF → 2NF: Removed partial dependencies from composite-key relations (e.g., moved `Product_Name` out of `Order_Item`).
- 2NF → 3NF: Removed transitive dependencies (e.g., `Category` separated from `Product` so `Cat_Name` doesn’t transitively depend on `Product_ID`). Derived attributes such as `Age` and `Order.Total` are not stored — they are computed by UDFs / Views to avoid update anomalies.

For the full normalization explanation and step-by-step justification see: [normalization_report.md.resolved](normalization_report.md.resolved)

Key decisions:

- Use subclass tables (`Manager`, `Worker`) for role-specific attributes to avoid NULL-heavy columns.
- Represent M:N using `Inventory` (Warehouse × Product) with `Quantity_On_Hand` as the associative attribute.
- Derived values (Age, Order totals, stock valuation) are computed via functions/views: not stored.

---

## 6. Schema in appropriate Normal form (Contributor: )

Final (3NF) schema summary (core tables):

- `Category` (Category_ID PK, Cat_Name)
- `Product` (Product_ID PK, Product_Name, Reorder_Lvl, Unit_Price, Category_ID FK)
- `Employee` (Emp_ID PK, Name, Email UNIQUE, Password_Hash, Password_Plain, DOB, Salary)
- `Emp_Phone` (Emp_ID FK, Phone_No) — Composite PK
- `Manager` (Emp_ID PK/FK, Bonus_Pct)
- `Worker` (Emp_ID PK/FK, Shift)
- `Warehouse` (Whs_ID PK, Location, Capacity, Manager_ID FK UNIQUE)
- `Inventory` (Whs_ID FK, Product_ID FK, Quantity_On_Hand) — Composite PK
- `Supplier` (Sup_ID PK, Sup_Name, Email)
- `Customer` (Cust_ID PK, Name, Address)
- `Orders` (Order_ID PK, Order_Date, Order_Type ENUM, Supplier_ID FK, Customer_ID FK)
- `Order_Item` (Item_ID PK, Order_ID FK, Product_ID FK, Quantity, Price)

See `schema.sql` for full DDL: [schema.sql](schema.sql)

---

## 7. RDBMS: procedures, cursors, triggers, functions used in Backend (Contributor: )

The project demonstrates several advanced RDBMS concepts:

- User-Defined Functions (UDFs): `CalculateAge(birth_date)`, `GetOrderTotal(o_id)`
- Views: `Stock_Valuation_View`, `Employee_Directory_View`
- Stored Procedures: `PlaceOutboundOrder(...)` (transactional), `GetLowStockAlerts()` (cursor)
- Triggers: `Before_Employee_Insert` (validation), `After_Inbound_OrderItem_Insert` (inventory auto-update)
- Transactions, SIGNAL/ERROR handling, row-level `FOR UPDATE` locks

Key SQL snippets (from `schema.sql`):

```sql
-- Calculate Age UDF
CREATE FUNCTION CalculateAge(birth_date DATE) 
RETURNS INT
DETERMINISTIC
BEGIN
    DECLARE calculated_age INT;
    SET calculated_age = TIMESTAMPDIFF(YEAR, birth_date, CURDATE());
    RETURN calculated_age;
END
```

```sql
-- Get Order Total UDF
CREATE FUNCTION GetOrderTotal(o_id INT) 
RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
    DECLARE total DECIMAL(12,2);
    SELECT IFNULL(SUM(Quantity * Price), 0) INTO total 
    FROM Order_Item 
    WHERE Order_ID = o_id;
    RETURN total;
END
```

```sql
-- PlaceOutboundOrder (transactional stored procedure)
CREATE PROCEDURE PlaceOutboundOrder(
    IN p_Cust_ID INT,
    IN p_Product_ID INT,
    IN p_Quantity INT,
    IN p_Whs_ID INT
)
BEGIN
    DECLARE v_Order_ID INT;
    DECLARE v_Current_Price DECIMAL(10,2);
    DECLARE v_Stock INT;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION 
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    START TRANSACTION;
    SELECT Quantity_On_Hand INTO v_Stock FROM Inventory 
    WHERE Product_ID = p_Product_ID AND Whs_ID = p_Whs_ID FOR UPDATE;
    IF v_Stock < p_Quantity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock for this order!';
    ELSE
        SELECT Unit_Price INTO v_Current_Price FROM Product WHERE Product_ID = p_Product_ID;
        INSERT INTO Orders (Order_Type, Customer_ID) VALUES ('OUTBOUND', p_Cust_ID);
        SET v_Order_ID = LAST_INSERT_ID();
        INSERT INTO Order_Item (Order_ID, Product_ID, Quantity, Price) 
        VALUES (v_Order_ID, p_Product_ID, p_Quantity, v_Current_Price);
        UPDATE Inventory 
        SET Quantity_On_Hand = Quantity_On_Hand - p_Quantity 
        WHERE Product_ID = p_Product_ID AND Whs_ID = p_Whs_ID;
    END IF;
    COMMIT;
END
```

```sql
-- Cursor example: GetLowStockAlerts()
CREATE PROCEDURE GetLowStockAlerts()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_Whs INT;
    DECLARE v_Prod VARCHAR(200);
    DECLARE v_Qty INT;
    DECLARE v_Reorder INT;
    DECLARE stock_cursor CURSOR FOR 
        SELECT i.Whs_ID, p.Product_Name, i.Quantity_On_Hand, p.Reorder_Lvl
        FROM Inventory i
        JOIN Product p ON i.Product_ID = p.Product_ID
        WHERE i.Quantity_On_Hand <= p.Reorder_Lvl;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    DROP TEMPORARY TABLE IF EXISTS LowStockReport;
    CREATE TEMPORARY TABLE LowStockReport (
        Warehouse_ID INT,
        Product VARCHAR(200),
        Current_Qty INT,
        Reorder_Level INT
    );
    OPEN stock_cursor;
    read_loop: LOOP
        FETCH stock_cursor INTO v_Whs, v_Prod, v_Qty, v_Reorder;
        IF done THEN
            LEAVE read_loop;
        END IF;
        INSERT INTO LowStockReport VALUES (v_Whs, v_Prod, v_Qty, v_Reorder);
    END LOOP;
    CLOSE stock_cursor;
    SELECT * FROM LowStockReport;
END
```

```sql
-- Trigger: Before inserting Employee, ensure minimum salary
CREATE TRIGGER Before_Employee_Insert
BEFORE INSERT ON Employee
FOR EACH ROW
BEGIN
    IF NEW.Salary < 15000 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Salary cannot be less than minimum wage (15,000)!';
    END IF;
END
```

```sql
-- Trigger: After inbound order item insert, update inventory
CREATE TRIGGER After_Inbound_OrderItem_Insert
AFTER INSERT ON Order_Item
FOR EACH ROW
BEGIN
    DECLARE v_Order_Type ENUM('INBOUND', 'OUTBOUND');
    SELECT Order_Type INTO v_Order_Type FROM Orders WHERE Order_ID = NEW.Order_ID;
    IF v_Order_Type = 'INBOUND' THEN
        UPDATE Inventory 
        SET Quantity_On_Hand = Quantity_On_Hand + NEW.Quantity
        WHERE Product_ID = NEW.Product_ID AND Whs_ID = 1;
    END IF;
END
```

---

## 8. Additional features of Front end (Contributor: )

- Role-Based Access Control (RBAC): Manager vs Worker. Protected routes and UI buttons.
- Reports page that calls DB Views / Procedures (`/api/reports/valuation`, `/api/reports/directory`, `/api/reports/low-stock`).
- Client-side live search & filtering for every data table.
- Animated slide-over panels for Add/Edit forms (Framer Motion).
- Toast notification system for success/error messages.
- Charts on Dashboard (Bar, Doughnut) using Chart.js.
- Skeleton loading states for better perceived performance.
- Three-layer validation:
  - HTML5 native form validations
  - React application-level validations and confirmations
  - Database-level constraints/triggers/procedures (propagated to frontend as errors)

---

## 9. Front end screenshots (3-4) (Contributor: )

Placeholders — replace with actual PNG/JPG screenshots when available:

- `screenshots/login_validation.png` — Login form with validation error shown
- `screenshots/report_generation.png` — Reports page / Stock valuation screenshot
- `screenshots/trigger_verification.png` — Demonstration of a trigger error (e.g., salary check)
- `screenshots/dashboard.png` — Dashboard with charts

---

## 10. Technology stack used for complete CP (Contributor: )

- Frontend: React (v19), Vite, TailwindCSS, Framer Motion, Chart.js, Axios, React Router
- Backend: Python Flask, mysql-connector-python, Werkzeug (password hashing)
- Database: MySQL 8.0 (DDL, Views, UDFs, Stored Procedures, Cursors, Triggers)
- Build / Dev: Vite for frontend; Flask dev server for backend

Architecture:

Frontend (SPA) ↔ REST JSON ↔ Flask API ↔ MySQL DB

Notes: the frontend and backend are decoupled. The frontend talks to endpoints under `/api/*`.

---

## Appendix: Key files (repository)

- [schema.sql](schema.sql)
- [normalization_report.md.resolved](normalization_report.md.resolved)
- [pre_normalized_eer.xml](pre_normalized_eer.xml)
- [post_normalized_eer.xml](post_normalized_eer.xml)
- [app.py](app.py)
- [insert_dummy_data.py](insert_dummy_data.py)
- [scripts/generate_report.py](scripts/generate_report.py)
- frontend: [frontend/package.json](frontend/package.json), [frontend/src](frontend/src)
