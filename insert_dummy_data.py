import mysql.connector
from datetime import date

def insert_data():
    try:
        # Establish connection to your local MySQL
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="harsh",
            database="wms_db"
        )
        cursor = conn.cursor()

        print("Connected to MySQL. Inserting data...")

        # 1. Insert Categories
        cursor.execute("INSERT IGNORE INTO Category (Category_ID, Cat_Name) VALUES (1, 'Electronics'), (2, 'Furniture'), (3, 'Perishables')")

        # 2. Insert Products
        products = [
            (1, 'ThinkPad T14 Laptop', 30, 1200.00, 1),
            (2, 'Ergonomic Office Chair', 50, 250.00, 2),
            (3, 'Wireless Mouse', 100, 25.00, 1),
            (4, 'Standing Desk', 20, 450.00, 2)
        ]
        cursor.executemany("INSERT IGNORE INTO Product (Product_ID, Product_Name, Reorder_Lvl, Unit_Price, Category_ID) VALUES (%s, %s, %s, %s, %s)", products)

        # 3. Insert Employees
        from werkzeug.security import generate_password_hash
        hashed_pw = generate_password_hash("password123")
        
        employees = [
            (1, 'Alice Smith', 'alice.s@company.com', hashed_pw, 'password123', date(1985, 4, 12), 85000.00),
            (2, 'Bob Jones', 'bob.j@company.com', hashed_pw, 'password123', date(1992, 8, 25), 45000.00),
            (3, 'Charlie Brown', 'charlie.b@company.com', hashed_pw, 'password123', date(1998, 11, 5), 42000.00)
        ]
        cursor.executemany("INSERT IGNORE INTO Employee (Emp_ID, Name, Email, Password_Hash, Password_Plain, DOB, Salary) VALUES (%s, %s, %s, %s, %s, %s, %s)", employees)

        # Employee Roles
        cursor.execute("INSERT IGNORE INTO Manager (Emp_ID, Bonus_Pct) VALUES (1, 15.0)")
        cursor.execute("INSERT IGNORE INTO Worker (Emp_ID, Shift) VALUES (2, 'Morning')")
        cursor.execute("INSERT IGNORE INTO Worker (Emp_ID, Shift) VALUES (3, 'Night')")

        # Phone numbers
        cursor.execute("INSERT IGNORE INTO Emp_Phone (Emp_ID, Phone_No) VALUES (1, '555-0101'), (1, '555-0102'), (2, '555-0201')")

        # 4. Insert Warehouses
        warehouses = [
            (1, 'North Wing Facility, NY', 50000, 1)
        ]
        cursor.executemany("INSERT IGNORE INTO Warehouse (Whs_ID, Location, Capacity, Manager_ID) VALUES (%s, %s, %s, %s)", warehouses)

        # 5. Inventory Setup
        inventory = [
            (1, 1, 150),  # Warehouse 1 has 150 Laptops
            (1, 2, 75),   # 75 Chairs
            (1, 3, 500),  # 500 Mice
            (1, 4, 15)    # 15 Standing Desks (Warning: Low Stock!)
        ]
        cursor.executemany("INSERT IGNORE INTO Inventory (Whs_ID, Product_ID, Quantity_On_Hand) VALUES (%s, %s, %s)", inventory)

        # 6. Insert Supplier and Customer
        cursor.execute("INSERT IGNORE INTO Supplier (Sup_ID, Sup_Name, Email) VALUES (1, 'TechGlobal Wholesale', 'sales@techglobal.com')")
        cursor.execute("INSERT IGNORE INTO Customer (Cust_ID, Name, Address) VALUES (1, 'Acme Corp', '123 Business Rd, NY')")

        # Commit all inserts
        conn.commit()
        print("Success! Dummy Data neatly inserted.")

    except mysql.connector.Error as err:
        print(f"Error: {err}")
    finally:
        if 'conn' in locals() and conn.is_connected():
            cursor.close()
            conn.close()

if __name__ == "__main__":
    insert_data()
