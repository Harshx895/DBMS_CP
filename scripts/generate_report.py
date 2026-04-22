#!/usr/bin/env python3
"""
Generate a Word (.docx) project report `Project_Report.docx` using repository files.

Run from the repository root. It reads `schema.sql`, normalization notes, EER XMLs,
backend `app.py`, frontend sources and produces a structured report with placeholders
for screenshots and contributor names.
"""

import os
import re
import json
from datetime import datetime

from docx import Document
from docx.shared import Pt
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT


def read_text(path):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        return f"<Could not read {path}: {e}>"


def extract_table_summaries(sql):
    pattern = re.compile(r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z0-9_]+)\s*\((.*?)\)\s*;", re.IGNORECASE | re.DOTALL)
    matches = list(pattern.finditer(sql))
    tables = []
    for m in matches:
        name = m.group(1)
        body = m.group(2)
        lines = [ln.strip().rstrip(',') for ln in body.splitlines() if ln.strip()]
        pk = []
        uniques = []
        fks = []
        for line in lines:
            u = line.upper()
            if 'PRIMARY KEY' in u:
                m_pk = re.search(r"PRIMARY KEY\s*\(([^)]+)\)", line, re.IGNORECASE)
                if m_pk:
                    pk.extend([c.strip(' `') for c in m_pk.group(1).split(',')])
                else:
                    m_col = re.match(r"`?([A-Za-z0-9_]+)`?\s+", line)
                    if m_col:
                        pk.append(m_col.group(1))
            if 'UNIQUE' in u:
                m_u = re.search(r"UNIQUE\s*\(([^)]+)\)", line, re.IGNORECASE)
                if m_u:
                    uniques.extend([c.strip(' `') for c in m_u.group(1).split(',')])
                else:
                    m_col = re.match(r"`?([A-Za-z0-9_]+)`?\s+.*UNIQUE", line, re.IGNORECASE)
                    if m_col:
                        uniques.append(m_col.group(1))
            if 'FOREIGN KEY' in u:
                m_fk = re.search(r"FOREIGN KEY\s*\(([^)]+)\)\s*REFERENCES\s*([A-Za-z0-9_]+)\s*\(([^)]+)\)", line, re.IGNORECASE)
                if m_fk:
                    fks.append({
                        'cols': [c.strip(' `') for c in m_fk.group(1).split(',')],
                        'ref_table': m_fk.group(2),
                        'ref_cols': [c.strip(' `') for c in m_fk.group(3).split(',')],
                    })
        tables.append({'name': name, 'primary_keys': list(dict.fromkeys(pk)), 'unique': list(dict.fromkeys(uniques)), 'foreign_keys': fks})
    return tables


def extract_sql_blocks(sql):
    # Extract FUNCTION / PROCEDURE / TRIGGER blocks ending with END //
    pattern = re.compile(r"(CREATE\s+(?:FUNCTION|PROCEDURE|TRIGGER)\b.*?END\s*//)", re.IGNORECASE | re.DOTALL)
    return [b.strip() for b in pattern.findall(sql)]


def add_code_block(doc, text, max_lines=400):
    # Add a preformatted block (monospace line-by-line)
    lines = text.splitlines()
    if len(lines) > max_lines:
        lines = lines[:max_lines] + ['... (truncated) ...']
    for ln in lines:
        p = doc.add_paragraph(ln)
        for r in p.runs:
            r.font.name = 'Courier New'
            r.font.size = Pt(8)


def generate_report():
    base = os.getcwd()
    # Files to include
    paths = {
        'schema': os.path.join(base, 'schema.sql'),
        'normalization': os.path.join(base, 'normalization_report.md.resolved'),
        'pre_eer': os.path.join(base, 'pre_normalized_eer.xml'),
        'post_eer': os.path.join(base, 'post_normalized_eer.xml'),
        'walkthrough': os.path.join(base, 'walkthrough.md.resolved'),
        'app_py': os.path.join(base, 'app.py'),
        'insert_dummy': os.path.join(base, 'insert_dummy_data.py'),
        'frontend_readme': os.path.join(base, 'frontend', 'README.md'),
        'package_json': os.path.join(base, 'frontend', 'package.json'),
        'reports_jsx': os.path.join(base, 'frontend', 'src', 'pages', 'Reports.jsx'),
        'login_jsx': os.path.join(base, 'frontend', 'src', 'pages', 'Login.jsx'),
        'inventory_jsx': os.path.join(base, 'frontend', 'src', 'pages', 'InventoryPage.jsx'),
        'products_jsx': os.path.join(base, 'frontend', 'src', 'pages', 'Products.jsx'),
        'dashboard_jsx': os.path.join(base, 'frontend', 'src', 'pages', 'Dashboard.jsx'),
    }

    texts = {k: read_text(p) for k, p in paths.items()}

    doc = Document()

    # Title Page
    p = doc.add_paragraph()
    p.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    r = p.add_run('NexGenWMS — Enterprise Warehouse Management System')
    r.bold = True
    r.font.size = Pt(24)
    doc.add_paragraph()
    p2 = doc.add_paragraph()
    p2.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    p2.add_run('Course Project Report').italic = True
    doc.add_paragraph()
    doc.add_paragraph(datetime.now().strftime('%B %d, %Y')).alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    doc.add_page_break()

    # 1. Title
    doc.add_heading('1. Title (Contributor: )', level=1)
    doc.add_paragraph('NexGenWMS — Enterprise Warehouse Management System')

    # 2. Group member details
    doc.add_heading('2. Group member details (Contributor: )', level=1)
    tbl = doc.add_table(rows=1, cols=4)
    hdr = tbl.rows[0].cells
    hdr[0].text = 'RollNo'
    hdr[1].text = 'PRNO'
    hdr[2].text = 'Name'
    hdr[3].text = 'Batch'
    # Add 4 placeholder rows
    for i in range(4):
        row = tbl.add_row().cells
        row[0].text = '_Fill_'
        row[1].text = '_Fill_'
        row[2].text = '_Fill_'
        row[3].text = '_Fill_'

    # 3. EER diagram
    doc.add_heading('3. EER diagram (Contributor: )', level=1)
    doc.add_paragraph('Pre-normalized EER (XML)')
    add_code_block(doc, texts.get('pre_eer', '<missing pre_normalized_eer.xml>'), max_lines=200)
    doc.add_paragraph('Post-normalized EER (XML)')
    add_code_block(doc, texts.get('post_eer', '<missing post_normalized_eer.xml>'), max_lines=200)
    doc.add_paragraph('Note: To include a rendered diagram, export the draw.io diagram as PNG and replace the XML text with the image.')

    # 4. Special attributes / Keys used in every ER
    doc.add_heading('4. Special attributes / Keys used in every ER (Contributor: )', level=1)
    schema = texts.get('schema', '')
    tables = extract_table_summaries(schema)
    for t in tables:
        doc.add_paragraph(f"Table: {t['name']}", style='List Bullet')
        doc.add_paragraph(f"Primary Key(s): {', '.join(t['primary_keys']) if t['primary_keys'] else '—'}")
        doc.add_paragraph(f"Unique: {', '.join(t['unique']) if t['unique'] else '—'}")
        if t['foreign_keys']:
            for fk in t['foreign_keys']:
                doc.add_paragraph(f"Foreign Key: {', '.join(fk['cols'])} → {fk['ref_table']}({', '.join(fk['ref_cols'])})")

    # 5. Normalization form used with justification
    doc.add_heading('5. Normalization form used with justification (Contributor: )', level=1)
    norm = texts.get('normalization', '')
    if norm and not norm.startswith('<Could not'):
        for ln in norm.splitlines():
            doc.add_paragraph(ln)
    else:
        doc.add_paragraph('Normalization notes not found; see normalization_report.md.resolved')

    # 6. Schema in appropriate Normal form
    doc.add_heading('6. Schema in appropriate Normal form (Contributor: )', level=1)
    doc.add_paragraph('Summary of tables (3NF):')
    for t in tables:
        doc.add_paragraph(f"- {t['name']}: PK={', '.join(t['primary_keys']) if t['primary_keys'] else '—'}; Unique={', '.join(t['unique']) if t['unique'] else '—'}")
    doc.add_paragraph('Full DDL is available in `schema.sql`.')

    # 7. RDBMS: procedures, cursor, trigger etc. used in Backend
    doc.add_heading('7. RDBMS: procedures, cursor, trigger etc. used in Backend (Contributor: )', level=1)
    blocks = extract_sql_blocks(schema)
    if blocks:
        for b in blocks:
            add_code_block(doc, b, max_lines=200)
    else:
        doc.add_paragraph('No procedure/trigger/function blocks found in schema.sql')

    # 8. Additional features of Front end
    doc.add_heading('8. Additional features of Front end (Contributor: )', level=1)
    features = []
    app_py = texts.get('app_py', '')
    if 'manager_required' in app_py or 'Protected' in texts.get('reports_jsx',''):
        features.append('Role-based access control (Manager / Worker) enforced in frontend and backend')
    if '/api/reports' in texts.get('reports_jsx','') or '/api/reports' in app_py:
        features.append('Report generation endpoints: /api/reports/valuation, /api/reports/directory, /api/reports/low-stock')
    if 'SlidePanel' in texts.get('inventory_jsx','') or 'SlidePanel' in texts.get('products_jsx',''):
        features.append('Animated slide-over panels for add/edit forms')
    if 'Toast' in texts.get('inventory_jsx','') or 'Toast' in texts.get('dashboard_jsx',''):
        features.append('Toast notification system for success/error messages')
    if 'Chart' in texts.get('dashboard_jsx','') or 'chart.js' in texts.get('package_json','').lower():
        features.append('Charts (Bar, Doughnut) on Dashboard using Chart.js')
    if 'Search' in texts.get('DataTable','') or 'searchPlaceholder' in texts.get('products_jsx',''):
        features.append('Client-side live search and filtering in data tables')
    if not features:
        doc.add_paragraph('Frontend features could not be auto-detected; please fill manually.')
    else:
        for f in features:
            doc.add_paragraph(f, style='List Bullet')

    # 9. Front end screenshots placeholders
    doc.add_heading('9. Front end screenshots (3-4) (Contributor: )', level=1)
    doc.add_paragraph('Please replace the placeholders below with actual screenshots (PNG/JPG).')
    screenshots = [
        ('Login form with validation', 'screenshots/login_validation.png'),
        ('Report generation / Stock Valuation view', 'screenshots/report_generation.png'),
        ('Trigger verification (e.g., salary trigger error)', 'screenshots/trigger_verification.png'),
        ('Dashboard with charts', 'screenshots/dashboard.png'),
    ]
    for desc, path in screenshots:
        doc.add_paragraph(f"- {desc}: (Place image at {path})")

    # 10. Technology stack used
    doc.add_heading('10. Technology stack used for complete CP (Contributor: )', level=1)
    try:
        pkg = json.loads(texts.get('package_json','{}'))
        fdeps = list(pkg.get('dependencies', {}).keys())
    except Exception:
        fdeps = []
    bdeps = []
    if 'flask' in app_py.lower():
        bdeps.append('Flask')
    if 'mysql.connector' in app_py or 'mysql-connector' in app_py.lower():
        bdeps.append('mysql-connector-python')
    if 'werkzeug' in app_py.lower():
        bdeps.append('Werkzeug (password hashing)')

    doc.add_paragraph('Frontend: ' + (', '.join(fdeps) if fdeps else 'React, Vite, Tailwind, Chart.js, Framer Motion, Axios'))
    doc.add_paragraph('Backend: ' + (', '.join(bdeps) if bdeps else 'Flask, mysql-connector-python, Werkzeug'))
    doc.add_paragraph('Database: MySQL 8 (DDL, Views, Functions, Procedures, Triggers)')

    # Footer note
    doc.add_page_break()
    doc.add_heading('Appendix: Key Files', level=1)
    doc.add_paragraph('Attached / referenced files:')
    for k, p in paths.items():
        doc.add_paragraph(f'- {os.path.relpath(p, base)}')

    out = os.path.join(base, 'Project_Report.docx')
    doc.save(out)
    print(f'Wrote {out}')


if __name__ == '__main__':
    generate_report()
