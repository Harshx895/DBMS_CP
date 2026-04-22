-- ==============================================================================
-- WAREHOUSE MANAGEMENT SYSTEM - DATABASE SCHEMA
-- This script contains DDL, Constraints, Functions, Views, Triggers & Procedures
-- ==============================================================================

-- Create and use database
DROP DATABASE IF EXISTS wms_db;
CREATE DATABASE wms_db;
USE wms_db;

-- ==========================================
-- 1. TABLES & CONSTRAINTS (3NF Normalized)
-- ==========================================

-- Category Table
CREATE TABLE IF NOT EXISTS Category (
    Category_ID INT AUTO_INCREMENT PRIMARY KEY,
    Cat_Name VARCHAR(100) NOT NULL UNIQUE
);

-- Product Table
CREATE TABLE IF NOT EXISTS Product (
    Product_ID INT AUTO_INCREMENT PRIMARY KEY,
    Product_Name VARCHAR(200) NOT NULL,
    Reorder_Lvl INT DEFAULT 10 CHECK (Reorder_Lvl >= 0),
    Unit_Price DECIMAL(10,2) NOT NULL CHECK (Unit_Price > 0),
    Category_ID INT,
    FOREIGN KEY (Category_ID) REFERENCES Category(Category_ID) ON DELETE SET NULL
);

-- Employee Superclass Table
CREATE TABLE IF NOT EXISTS Employee (
    Emp_ID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Password_Plain VARCHAR(50) NOT NULL DEFAULT 'password123',
    DOB DATE NOT NULL,
    Salary DECIMAL(10,2) NOT NULL CHECK (Salary >= 0)
);

-- Employee Phone (Weak Entity for Multivalued Attribute)
CREATE TABLE IF NOT EXISTS Emp_Phone (
    Emp_ID INT,
    Phone_No VARCHAR(20),
    PRIMARY KEY (Emp_ID, Phone_No),
    FOREIGN KEY (Emp_ID) REFERENCES Employee(Emp_ID) ON DELETE CASCADE
);

-- Manager Subclass
CREATE TABLE IF NOT EXISTS Manager (
    Emp_ID INT PRIMARY KEY,
    Bonus_Pct DECIMAL(5,2) DEFAULT 0 CHECK (Bonus_Pct >= 0),
    FOREIGN KEY (Emp_ID) REFERENCES Employee(Emp_ID) ON DELETE CASCADE
);

-- Worker Subclass
CREATE TABLE IF NOT EXISTS Worker (
    Emp_ID INT PRIMARY KEY,
    Shift VARCHAR(50) NOT NULL,
    FOREIGN KEY (Emp_ID) REFERENCES Employee(Emp_ID) ON DELETE CASCADE
);

-- Warehouse Table
CREATE TABLE IF NOT EXISTS Warehouse (
    Whs_ID INT AUTO_INCREMENT PRIMARY KEY,
    Location VARCHAR(255) NOT NULL,
    Capacity INT NOT NULL CHECK (Capacity > 0),
    Manager_ID INT UNIQUE, -- 1:1 Relationship
    FOREIGN KEY (Manager_ID) REFERENCES Manager(Emp_ID) ON DELETE SET NULL
);

-- Inventory (Associative Entity for M:N between Warehouse and Product)
CREATE TABLE IF NOT EXISTS Inventory (
    Whs_ID INT,
    Product_ID INT,
    Quantity_On_Hand INT DEFAULT 0 CHECK (Quantity_On_Hand >= 0),
    PRIMARY KEY (Whs_ID, Product_ID),
    FOREIGN KEY (Whs_ID) REFERENCES Warehouse(Whs_ID) ON DELETE CASCADE,
    FOREIGN KEY (Product_ID) REFERENCES Product(Product_ID) ON DELETE CASCADE
);

-- Supplier Table
CREATE TABLE IF NOT EXISTS Supplier (
    Sup_ID INT AUTO_INCREMENT PRIMARY KEY,
    Sup_Name VARCHAR(200) NOT NULL,
    Email VARCHAR(150) UNIQUE
);

-- Customer Table
CREATE TABLE IF NOT EXISTS Customer (
    Cust_ID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(200) NOT NULL,
    Address TEXT
);

-- Order Table (Unified Transaction Table)
CREATE TABLE IF NOT EXISTS Orders (
    Order_ID INT AUTO_INCREMENT PRIMARY KEY,
    Order_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Order_Type ENUM('INBOUND', 'OUTBOUND') NOT NULL,
    Supplier_ID INT,
    Customer_ID INT,
    FOREIGN KEY (Supplier_ID) REFERENCES Supplier(Sup_ID) ON DELETE SET NULL,
    FOREIGN KEY (Customer_ID) REFERENCES Customer(Cust_ID) ON DELETE SET NULL
);

-- Order Item (Weak Entity / Order Details)
CREATE TABLE IF NOT EXISTS Order_Item (
    Item_ID INT AUTO_INCREMENT PRIMARY KEY,
    Order_ID INT NOT NULL,
    Product_ID INT NOT NULL,
    Quantity INT NOT NULL CHECK (Quantity > 0),
    Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0),
    FOREIGN KEY (Order_ID) REFERENCES Orders(Order_ID) ON DELETE CASCADE,
    FOREIGN KEY (Product_ID) REFERENCES Product(Product_ID) ON DELETE CASCADE
);


-- ==========================================
-- 2. INDEXES (Performance Optimization)
-- ==========================================
CREATE INDEX idx_emp_email ON Employee(Email);
CREATE INDEX idx_prod_name ON Product(Product_Name);


-- ==========================================
-- 3. USER-DEFINED FUNCTIONS
-- ==========================================
DROP FUNCTION IF EXISTS CalculateAge;
DROP FUNCTION IF EXISTS GetOrderTotal;

DELIMITER //

-- Function to dynamically calculate Employee Age (resolves 3NF derived attribute issue)
CREATE FUNCTION CalculateAge(birth_date DATE) 
RETURNS INT
DETERMINISTIC
BEGIN
    DECLARE calculated_age INT;
    SET calculated_age = TIMESTAMPDIFF(YEAR, birth_date, CURDATE());
    RETURN calculated_age;
END //

-- Function to calculate Total Order Amount
CREATE FUNCTION GetOrderTotal(o_id INT) 
RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
    DECLARE total DECIMAL(12,2);
    SELECT IFNULL(SUM(Quantity * Price), 0) INTO total 
    FROM Order_Item 
    WHERE Order_ID = o_id;
    RETURN total;
END //

DELIMITER ;


-- ==========================================
-- 4. VIEWS
-- ==========================================

-- View: Dashboard summary of current stock valuation
CREATE OR REPLACE VIEW Stock_Valuation_View AS
SELECT 
    w.Whs_ID, 
    w.Location, 
    p.Product_ID, 
    p.Product_Name, 
    i.Quantity_On_Hand, 
    p.Unit_Price,
    (i.Quantity_On_Hand * p.Unit_Price) AS Total_Value
FROM Inventory i
JOIN Product p ON i.Product_ID = p.Product_ID
JOIN Warehouse w ON i.Whs_ID = w.Whs_ID;

-- View: Employee Directory with dynamically calculated Age
CREATE OR REPLACE VIEW Employee_Directory_View AS
SELECT 
    e.Emp_ID, 
    e.Name, 
    e.Email, 
    CalculateAge(e.DOB) AS Age, 
    e.Salary,
    CASE 
        WHEN m.Emp_ID IS NOT NULL THEN 'Manager'
        WHEN w.Emp_ID IS NOT NULL THEN 'Worker'
        ELSE 'Unassigned'
    END AS Role
FROM Employee e
LEFT JOIN Manager m ON e.Emp_ID = m.Emp_ID
LEFT JOIN Worker w ON e.Emp_ID = w.Emp_ID;


-- ==========================================
-- 5. PROCEDURES & CURSORS & TRANSACTIONS
-- ==========================================
DELIMITER //

-- Procedure 1: Place an Outbound Order using Transactions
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
    
    -- Error handling: If any SQL statement fails, rollback the transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION 
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- START ACID TRANSACTION
    START TRANSACTION;
    
    -- 1. Check current stock using a select query
    SELECT Quantity_On_Hand INTO v_Stock FROM Inventory 
    WHERE Product_ID = p_Product_ID AND Whs_ID = p_Whs_ID FOR UPDATE;
    
    IF v_Stock < p_Quantity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock for this order!';
    ELSE
        -- 2. Get current price
        SELECT Unit_Price INTO v_Current_Price FROM Product WHERE Product_ID = p_Product_ID;
        
        -- 3. Create the Order Parent Record
        INSERT INTO Orders (Order_Type, Customer_ID) VALUES ('OUTBOUND', p_Cust_ID);
        SET v_Order_ID = LAST_INSERT_ID();
        
        -- 4. Create the Order Item Child Record
        INSERT INTO Order_Item (Order_ID, Product_ID, Quantity, Price) 
        VALUES (v_Order_ID, p_Product_ID, p_Quantity, v_Current_Price);
        
        -- 5. Deduct from Inventory
        UPDATE Inventory 
        SET Quantity_On_Hand = Quantity_On_Hand - p_Quantity 
        WHERE Product_ID = p_Product_ID AND Whs_ID = p_Whs_ID;
        
    END IF;
    
    -- Everything succeeded, commit to database
    COMMIT;
END //

-- Procedure 2: Cursor Example to find all low stock items across warehouses
CREATE PROCEDURE GetLowStockAlerts()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_Whs INT;
    DECLARE v_Prod VARCHAR(200);
    DECLARE v_Qty INT;
    DECLARE v_Reorder INT;
    
    -- Declare the Cursor
    DECLARE stock_cursor CURSOR FOR 
        SELECT i.Whs_ID, p.Product_Name, i.Quantity_On_Hand, p.Reorder_Lvl
        FROM Inventory i
        JOIN Product p ON i.Product_ID = p.Product_ID
        WHERE i.Quantity_On_Hand <= p.Reorder_Lvl;
        
    -- Handle end of rows
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    -- Create a temporary table to store the results of the cursor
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
        
        -- Insert row-by-row logic here. (In this example, dumping to a temp table so we can view it)
        INSERT INTO LowStockReport VALUES (v_Whs, v_Prod, v_Qty, v_Reorder);
    END LOOP;
    
    CLOSE stock_cursor;
    
    -- Return the compiled report
    SELECT * FROM LowStockReport;
END //

DELIMITER ;


-- ==========================================
-- 6. TRIGGERS
-- ==========================================
DELIMITER //

-- Trigger: Automatically block setting an employee salary below minimum wage
CREATE TRIGGER Before_Employee_Insert
BEFORE INSERT ON Employee
FOR EACH ROW
BEGIN
    IF NEW.Salary < 15000 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Salary cannot be less than minimum wage (15,000)!';
    END IF;
END //

-- Trigger: Automatically update inventory when an INBOUND order item is added
-- Note: Outbound is handled by our Transaction Procedure. This shows multiple ways to handle logic.
CREATE TRIGGER After_Inbound_OrderItem_Insert
AFTER INSERT ON Order_Item
FOR EACH ROW
BEGIN
    DECLARE v_Order_Type ENUM('INBOUND', 'OUTBOUND');
    
    -- Check order type
    SELECT Order_Type INTO v_Order_Type FROM Orders WHERE Order_ID = NEW.Order_ID;
    
    IF v_Order_Type = 'INBOUND' THEN
        -- We just assume it goes to Warehouse 1 for inbound auto-triggers, 
        -- or you would need warehouse selection logic on inbound too.
        UPDATE Inventory 
        SET Quantity_On_Hand = Quantity_On_Hand + NEW.Quantity
        WHERE Product_ID = NEW.Product_ID AND Whs_ID = 1;
    END IF;
END //

DELIMITER ;

-- End of File
