from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from werkzeug.security import check_password_hash
from functools import wraps
from decimal import Decimal
from datetime import date, datetime
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ---------------------------------------------------------------------------
# Helper: JSON serializer for Decimal / date / datetime
# ---------------------------------------------------------------------------
def serialize(rows):
    """Convert list-of-dicts so every value is JSON-safe."""
    if not rows:
        return rows
    out = []
    for row in rows:
        d = {}
        for k, v in row.items():
            if isinstance(v, Decimal):
                d[k] = float(v)
            elif isinstance(v, (date, datetime)):
                d[k] = v.isoformat()
            else:
                d[k] = v
        out.append(d)
    return out

# ---------------------------------------------------------------------------
# DB connection
# ---------------------------------------------------------------------------
def get_db():
    try:
        return mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "wms_db"),
            port=int(os.getenv("DB_PORT", 3306)),
        )
    except Error as e:
        print(f"DB error: {e}")
        return None

# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------
def get_auth_user():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        try:
            emp_id, role = auth[7:].split(":")
            return {"emp_id": int(emp_id), "role": role}
        except Exception:
            pass
    return None

def login_required(f):
    @wraps(f)
    def wrapper(*a, **kw):
        if not get_auth_user():
            return jsonify({"error": "Unauthorized"}), 401
        return f(*a, **kw)
    return wrapper

def manager_required(f):
    @wraps(f)
    def wrapper(*a, **kw):
        u = get_auth_user()
        if not u or u["role"] != "Manager":
            return jsonify({"error": "Managers only"}), 403
        return f(*a, **kw)
    return wrapper

# ===== LOGIN =====
@app.route("/api/login", methods=["POST"])
def login():
    data = request.json
    email, pw = data.get("email"), data.get("password")
    conn = get_db()
    if not conn:
        return jsonify({"error": "DB offline"}), 500
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Employee_Directory_View WHERE Email=%s", (email,))
    view = cur.fetchone()
    cur.execute("SELECT Password_Hash FROM Employee WHERE Email=%s", (email,))
    emp = cur.fetchone()
    cur.close(); conn.close()
    if view and emp and check_password_hash(emp["Password_Hash"], pw):
        return jsonify({"token": f"{view['Emp_ID']}:{view['Role']}",
                        "user": {"id": view["Emp_ID"], "name": view["Name"],
                                 "email": view["Email"], "role": view["Role"]}})
    return jsonify({"error": "Invalid credentials"}), 401

# ===== CATEGORIES =====
@app.route("/api/categories", methods=["GET"])
@login_required
def get_categories():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Category ORDER BY Category_ID")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/categories", methods=["POST"])
@manager_required
def add_category():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Category (Cat_Name) VALUES (%s)", (d["cat_name"],))
        conn.commit()
        return jsonify({"message": "Category created", "id": cur.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/categories/<int:id>", methods=["PUT"])
@manager_required
def update_category(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Category SET Cat_Name=%s WHERE Category_ID=%s", (d["cat_name"], id))
        conn.commit()
        return jsonify({"message": "Category updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/categories/<int:id>", methods=["DELETE"])
@manager_required
def delete_category(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Category WHERE Category_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Category deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== PRODUCTS =====
@app.route("/api/products", methods=["GET"])
@login_required
def get_products():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("""SELECT p.*, c.Cat_Name FROM Product p
                   LEFT JOIN Category c ON p.Category_ID=c.Category_ID
                   ORDER BY p.Product_ID""")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/products", methods=["POST"])
@manager_required
def add_product():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Product (Product_Name, Reorder_Lvl, Unit_Price, Category_ID) VALUES (%s,%s,%s,%s)",
                    (d["product_name"], d.get("reorder_lvl", 10), d["unit_price"], d.get("category_id")))
        conn.commit()
        return jsonify({"message": "Product created", "id": cur.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/products/<int:id>", methods=["PUT"])
@manager_required
def update_product(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Product SET Product_Name=%s, Reorder_Lvl=%s, Unit_Price=%s, Category_ID=%s WHERE Product_ID=%s",
                    (d["product_name"], d.get("reorder_lvl", 10), d["unit_price"], d.get("category_id"), id))
        conn.commit()
        return jsonify({"message": "Product updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/products/<int:id>", methods=["DELETE"])
@manager_required
def delete_product(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Product WHERE Product_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Product deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== EMPLOYEES (with phones + role) =====
@app.route("/api/employees", methods=["GET"])
@login_required
def get_employees():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Employee_Directory_View ORDER BY Emp_ID")
    emps = cur.fetchall()
    # Attach phones & subclass details per employee
    for emp in emps:
        cur.execute("SELECT Phone_No FROM Emp_Phone WHERE Emp_ID=%s", (emp["Emp_ID"],))
        emp["phones"] = [r["Phone_No"] for r in cur.fetchall()]
        if emp["Role"] == "Manager":
            cur.execute("SELECT Bonus_Pct FROM Manager WHERE Emp_ID=%s", (emp["Emp_ID"],))
            m = cur.fetchone()
            emp["bonus_pct"] = float(m["Bonus_Pct"]) if m else 0
        elif emp["Role"] == "Worker":
            cur.execute("SELECT Shift FROM Worker WHERE Emp_ID=%s", (emp["Emp_ID"],))
            w = cur.fetchone()
            emp["shift"] = w["Shift"] if w else ""
    cur.close(); conn.close()
    return jsonify(serialize(emps))

@app.route("/api/employees", methods=["POST"])
@manager_required
def add_employee():
    d = request.json; conn = get_db(); cur = conn.cursor()
    from werkzeug.security import generate_password_hash
    plain_pw = d.get("password", "password123")
    pw = generate_password_hash(plain_pw)
    try:
        cur.execute("INSERT INTO Employee (Name, Email, Password_Hash, Password_Plain, DOB, Salary) VALUES (%s,%s,%s,%s,%s,%s)",
                    (d["name"], d["email"], pw, plain_pw, d["dob"], d["salary"]))
        eid = cur.lastrowid
        role = d.get("role", "Worker")
        if role == "Manager":
            cur.execute("INSERT INTO Manager (Emp_ID, Bonus_Pct) VALUES (%s,%s)", (eid, d.get("bonus_pct", 0)))
        else:
            cur.execute("INSERT INTO Worker (Emp_ID, Shift) VALUES (%s,%s)", (eid, d.get("shift", "Morning")))
        # Phones
        for ph in d.get("phones", []):
            if ph.strip():
                cur.execute("INSERT INTO Emp_Phone (Emp_ID, Phone_No) VALUES (%s,%s)", (eid, ph.strip()))
        conn.commit()
        return jsonify({"message": "Employee created", "id": eid}), 201
    except Error as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/employees/<int:id>", methods=["PUT"])
@manager_required
def update_employee(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Employee SET Name=%s, Email=%s, DOB=%s, Salary=%s WHERE Emp_ID=%s",
                    (d["name"], d["email"], d["dob"], d["salary"], id))
        # Update role subclass
        role = d.get("role", "Worker")
        cur.execute("DELETE FROM Manager WHERE Emp_ID=%s", (id,))
        cur.execute("DELETE FROM Worker WHERE Emp_ID=%s", (id,))
        if role == "Manager":
            cur.execute("INSERT INTO Manager (Emp_ID, Bonus_Pct) VALUES (%s,%s)", (id, d.get("bonus_pct", 0)))
        else:
            cur.execute("INSERT INTO Worker (Emp_ID, Shift) VALUES (%s,%s)", (id, d.get("shift", "Morning")))
        # Replace phones
        cur.execute("DELETE FROM Emp_Phone WHERE Emp_ID=%s", (id,))
        for ph in d.get("phones", []):
            if ph.strip():
                cur.execute("INSERT INTO Emp_Phone (Emp_ID, Phone_No) VALUES (%s,%s)", (id, ph.strip()))
        conn.commit()
        return jsonify({"message": "Employee updated"})
    except Error as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/employees/<int:id>", methods=["DELETE"])
@manager_required
def delete_employee(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Employee WHERE Emp_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Employee deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== WAREHOUSES =====
@app.route("/api/warehouses", methods=["GET"])
@login_required
def get_warehouses():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("""SELECT w.*, e.Name as Manager_Name FROM Warehouse w
                   LEFT JOIN Employee e ON w.Manager_ID=e.Emp_ID ORDER BY w.Whs_ID""")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/warehouses", methods=["POST"])
@manager_required
def add_warehouse():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Warehouse (Location, Capacity, Manager_ID) VALUES (%s,%s,%s)",
                    (d["location"], d["capacity"], d.get("manager_id") or None))
        conn.commit()
        return jsonify({"message": "Warehouse created", "id": cur.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/warehouses/<int:id>", methods=["PUT"])
@manager_required
def update_warehouse(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Warehouse SET Location=%s, Capacity=%s, Manager_ID=%s WHERE Whs_ID=%s",
                    (d["location"], d["capacity"], d.get("manager_id") or None, id))
        conn.commit()
        return jsonify({"message": "Warehouse updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/warehouses/<int:id>", methods=["DELETE"])
@manager_required
def delete_warehouse(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Warehouse WHERE Whs_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Warehouse deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== INVENTORY =====
@app.route("/api/inventory", methods=["GET"])
@login_required
def get_inventory():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("""SELECT i.*, p.Product_Name, w.Location as Warehouse_Location
                   FROM Inventory i
                   JOIN Product p ON i.Product_ID=p.Product_ID
                   JOIN Warehouse w ON i.Whs_ID=w.Whs_ID
                   ORDER BY w.Whs_ID, p.Product_Name""")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/inventory", methods=["POST"])
@manager_required
def add_inventory():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Inventory (Whs_ID, Product_ID, Quantity_On_Hand) VALUES (%s,%s,%s)",
                    (d["whs_id"], d["product_id"], d.get("quantity", 0)))
        conn.commit()
        return jsonify({"message": "Inventory record created"}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/inventory/<int:whs_id>/<int:prod_id>", methods=["PUT"])
@manager_required
def update_inventory(whs_id, prod_id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Inventory SET Quantity_On_Hand=%s WHERE Whs_ID=%s AND Product_ID=%s",
                    (d["quantity"], whs_id, prod_id))
        conn.commit()
        return jsonify({"message": "Inventory updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/inventory/<int:whs_id>/<int:prod_id>", methods=["DELETE"])
@manager_required
def delete_inventory(whs_id, prod_id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Inventory WHERE Whs_ID=%s AND Product_ID=%s", (whs_id, prod_id))
        conn.commit()
        return jsonify({"message": "Inventory record deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== SUPPLIERS =====
@app.route("/api/suppliers", methods=["GET"])
@login_required
def get_suppliers():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Supplier ORDER BY Sup_ID")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/suppliers", methods=["POST"])
@manager_required
def add_supplier():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Supplier (Sup_Name, Email) VALUES (%s,%s)",
                    (d["sup_name"], d.get("email")))
        conn.commit()
        return jsonify({"message": "Supplier created", "id": cur.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/suppliers/<int:id>", methods=["PUT"])
@manager_required
def update_supplier(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Supplier SET Sup_Name=%s, Email=%s WHERE Sup_ID=%s",
                    (d["sup_name"], d.get("email"), id))
        conn.commit()
        return jsonify({"message": "Supplier updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/suppliers/<int:id>", methods=["DELETE"])
@manager_required
def delete_supplier(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Supplier WHERE Sup_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Supplier deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== CUSTOMERS =====
@app.route("/api/customers", methods=["GET"])
@login_required
def get_customers():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Customer ORDER BY Cust_ID")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/customers", methods=["POST"])
@manager_required
def add_customer():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("INSERT INTO Customer (Name, Address) VALUES (%s,%s)",
                    (d["name"], d.get("address")))
        conn.commit()
        return jsonify({"message": "Customer created", "id": cur.lastrowid}), 201
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/customers/<int:id>", methods=["PUT"])
@manager_required
def update_customer(id):
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("UPDATE Customer SET Name=%s, Address=%s WHERE Cust_ID=%s",
                    (d["name"], d.get("address"), id))
        conn.commit()
        return jsonify({"message": "Customer updated"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/customers/<int:id>", methods=["DELETE"])
@manager_required
def delete_customer(id):
    conn = get_db(); cur = conn.cursor()
    try:
        cur.execute("DELETE FROM Customer WHERE Cust_ID=%s", (id,))
        conn.commit()
        return jsonify({"message": "Customer deleted"})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== ORDERS (Outbound via Procedure, Inbound via Trigger) =====
@app.route("/api/orders", methods=["GET"])
@login_required
def get_orders():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("""SELECT o.*, c.Name as Customer_Name, s.Sup_Name as Supplier_Name,
                   GetOrderTotal(o.Order_ID) as Total_Amount
                   FROM Orders o
                   LEFT JOIN Customer c ON o.Customer_ID=c.Cust_ID
                   LEFT JOIN Supplier s ON o.Supplier_ID=s.Sup_ID
                   ORDER BY o.Order_Date DESC""")
    orders = serialize(cur.fetchall())
    # Attach items to each order
    for o in orders:
        cur.execute("""SELECT oi.*, p.Product_Name FROM Order_Item oi
                       JOIN Product p ON oi.Product_ID=p.Product_ID
                       WHERE oi.Order_ID=%s""", (o["Order_ID"],))
        o["items"] = serialize(cur.fetchall())
    cur.close(); conn.close()
    return jsonify(orders)

@app.route("/api/orders/outbound", methods=["POST"])
@login_required
def place_outbound():
    d = request.json; conn = get_db(); cur = conn.cursor()
    try:
        cur.callproc("PlaceOutboundOrder",
                     (d["customer_id"], d["product_id"], d["quantity"], d.get("whs_id", 1)))
        conn.commit()
        return jsonify({"message": "Outbound order committed via Stored Procedure + Transaction."})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

@app.route("/api/orders/inbound", methods=["POST"])
@manager_required
def place_inbound():
    d = request.json; conn = get_db(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute("INSERT INTO Orders (Order_Type, Supplier_ID) VALUES ('INBOUND',%s)", (d["supplier_id"],))
        oid = cur.lastrowid
        cur.execute("SELECT Unit_Price FROM Product WHERE Product_ID=%s", (d["product_id"],))
        price = cur.fetchone()["Unit_Price"]
        cur.execute("INSERT INTO Order_Item (Order_ID, Product_ID, Quantity, Price) VALUES (%s,%s,%s,%s)",
                    (oid, d["product_id"], d["quantity"], price))
        conn.commit()
        return jsonify({"message": "Inbound shipment logged. Trigger auto-updated inventory."})
    except Error as e:
        return jsonify({"error": str(e)}), 400
    finally:
        cur.close(); conn.close()

# ===== REPORTS (Views, Cursor, UDF) =====
@app.route("/api/reports/valuation", methods=["GET"])
@login_required
def report_valuation():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Stock_Valuation_View")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/reports/directory", methods=["GET"])
@login_required
def report_directory():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM Employee_Directory_View")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(serialize(rows))

@app.route("/api/reports/low-stock", methods=["GET"])
@login_required
def report_low_stock():
    conn = get_db(); cur = conn.cursor()
    try:
        cur.callproc("GetLowStockAlerts")
        rows = []
        for result in cur.stored_results():
            for r in result.fetchall():
                rows.append({"whs_id": r[0], "product_name": r[1], "qty": r[2], "reorder_lvl": r[3]})
    except Exception:
        rows = []
    cur.close(); conn.close()
    return jsonify(rows)

@app.route("/api/reports/order-total/<int:oid>", methods=["GET"])
@login_required
def report_order_total(oid):
    conn = get_db(); cur = conn.cursor()
    cur.execute("SELECT GetOrderTotal(%s) as total", (oid,))
    total = cur.fetchone()[0]
    cur.close(); conn.close()
    return jsonify({"order_id": oid, "total": float(total)})

# ===== Dashboard stats =====
@app.route("/api/dashboard", methods=["GET"])
@login_required
def dashboard():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    stats = {}
    cur.execute("SELECT COUNT(*) as c FROM Product"); stats["products"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) as c FROM Orders"); stats["orders"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) as c FROM Employee"); stats["employees"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) as c FROM Warehouse"); stats["warehouses"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) as c FROM Customer"); stats["customers"] = cur.fetchone()["c"]
    cur.execute("SELECT COUNT(*) as c FROM Supplier"); stats["suppliers"] = cur.fetchone()["c"]
    cur.execute("SELECT COALESCE(SUM(Quantity_On_Hand * Unit_Price),0) as v FROM Inventory i JOIN Product p ON i.Product_ID=p.Product_ID")
    stats["inventory_value"] = float(cur.fetchone()["v"])
    # Category breakdown for charts
    cur.execute("""SELECT c.Cat_Name, COUNT(p.Product_ID) as product_count,
                   COALESCE(SUM(i.Quantity_On_Hand),0) as total_qty
                   FROM Category c
                   LEFT JOIN Product p ON c.Category_ID=p.Category_ID
                   LEFT JOIN Inventory i ON p.Product_ID=i.Product_ID
                   GROUP BY c.Category_ID, c.Cat_Name""")
    stats["category_breakdown"] = serialize(cur.fetchall())
    # Recent orders
    cur.execute("""SELECT o.Order_ID, o.Order_Date, o.Order_Type,
                   c.Name as Customer_Name, s.Sup_Name as Supplier_Name
                   FROM Orders o LEFT JOIN Customer c ON o.Customer_ID=c.Cust_ID
                   LEFT JOIN Supplier s ON o.Supplier_ID=s.Sup_ID
                   ORDER BY o.Order_Date DESC LIMIT 5""")
    stats["recent_orders"] = serialize(cur.fetchall())
    cur.close(); conn.close()
    return jsonify(stats)

# Helper endpoint: list available managers for warehouse assignment
@app.route("/api/managers", methods=["GET"])
@login_required
def get_managers():
    conn = get_db(); cur = conn.cursor(dictionary=True)
    cur.execute("SELECT m.Emp_ID, e.Name FROM Manager m JOIN Employee e ON m.Emp_ID=e.Emp_ID")
    rows = cur.fetchall(); cur.close(); conn.close()
    return jsonify(rows)

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
