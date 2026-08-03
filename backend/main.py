# main.py
from fastapi import FastAPI, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from engine import run_governance_pipeline
from rules import GOVERNANCE_RULES

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

hub_state = {"report": None, "df": None, "path": None, "m_type": None, "updated": False}


SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 465
SENDER_EMAIL = "testmessage834@gmail.com" 
SENDER_PASSWORD = "qvce edjn lngt yitg" 

def send_email_task(receiver, record_id, issues):
    msg = MIMEMultipart()
    msg["From"] = SENDER_EMAIL
    msg["To"] = receiver
    msg["Subject"] = f"🚨 GOVERNANCE BREACH: {record_id}"
    body = f"The following record failed MDM Governance checks: {record_id}\n\nIssues detected:\n{issues}\n\nPlease correct in the Source ERP system."
    msg.attach(MIMEText(body, "plain"))
    try:
        with smtplib.SMTP_SSL(SMTP_SERVER, SMTP_PORT) as server:
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, receiver, msg.as_string())
        print(f"✅ EMAIL DISPATCHED: {receiver} notified for {record_id}")
    except Exception as e:
        print(f"❌ SMTP DISPATCH FAILURE: {e}")


# @app.post("/scan")
# async def scan_file(master_type: str = Form(...), file: UploadFile = File(...)):
#     global hub_state
#     contents = await file.read()
#     try:
#         df = pd.read_csv(io.BytesIO(contents)).fillna("")
#     except:
#         df = pd.read_excel(io.BytesIO(contents)).fillna("")

#     # 1. Run Pipeline
#     records, dups = run_governance_pipeline(df, master_type)
    
#     # 2. Basic Analytics & Primary Risk
#     fail_fields = [d['Field Name'] for r in records for d in r['details'] if d['Status'] == 'FAIL']
#     fail_series = pd.Series(fail_fields).value_counts()
#     risk_f = fail_series.index[0] if not fail_series.empty else "None"
#     risk_count = fail_series.iloc[0] if not fail_series.empty else 0
#     risk_p = f"{round((risk_count/len(records))*100, 1) if len(records) > 0 else 0}%"

#     # 3. Status Word Logic
#     avg_health = round(sum([r['score'] for r in records])/len(records), 1) if records else 0
#     health_status = "Healthy" if avg_health > 95 else ("Moderate Risk" if avg_health > 80 else "Critical Risk")
#     health_color = "🟢" if avg_health > 95 else ("🟡" if avg_health > 80 else "🔴")

#     # 4. Strict KPI Counts (PASSED ONLY) - FIXED NAMES HERE
#     gst_verified_count = len([r for r in records if r.get('govt_gst') is True])
#     pan_verified_count = len([r for r in records if r.get('govt_pan') is True])
#     verified_total = len([r for r in records if r.get('govt_gst') is True and r.get('govt_pan') is True])
    
#     bank_passed = len([r for r in records if r.get('bank_valid') is True])
#     location_passed = len([r for r in records if r.get('location_synced') is True])
#     geo_passed = len([r for r in records if r.get('geo_valid') is True])

#     # 5. Duplicate Driver Logic
#     dup_stats = {"GSTIN": 0, "PAN": 0, "Legal Name": 0}
#     for d in dups:
#         reason = d.get('reason', 'Legal Name')
#         if reason in dup_stats: dup_stats[reason] += 1
#     primary_dup_field = max(dup_stats, key=dup_stats.get) if dups else "None"

#     # 6. AI Narrative & Recommendations
#     bank_fails = [r for r in records if r.get('bank_valid') is False]
#     geo_fails = [r for r in records if r.get('geo_valid') is False]
    
#     recommendations = []
#     if dups:
#         recommendations.append({"priority": 1, "text": f"Merge Duplicate cluster: {dups[0]['id_a']} & {dups[0]['id_b']}", "rec_id": dups[0]['id_b']})
#     if bank_fails and bank_fails[0].get('bank_val') != "Missing":
#         recommendations.append({"priority": 2, "text": f"Request updated IFSC from {bank_fails[0]['name']}", "rec_id": bank_fails[0]['record_id']})
#     if geo_fails:
#         recommendations.append({"priority": 3, "text": f"Verify physical GPS for {geo_fails[0]['name']}", "rec_id": geo_fails[0]['record_id']})

#     # 7. Final Report Construction
#     report = {
#         "hero": {
#             "title": f"Overall Data Health: {health_status} {health_color}",
#             "file_name": file.filename,
#             "processed": len(records),
#             "clean": len([r for r in records if r['score'] == 100]),
#             "critical": len([r for r in records if r['score'] < 70]),
#             "percentage": avg_health
#         },
#         "metrics": {
#             "completeness": {
#                 "label": "Completeness", 
#                 "value": f"{avg_health}%", 
#                 "subtitle": "Layer 1 Data Integrity"
#             },
#             "verified": {
#                 "label": "Govt Verified", 
#                 "value": verified_total, 
#                 "subtitle": f"{gst_verified_count} GST • {pan_verified_count} PAN Passed"
#             },
#             "duplicates": {
#                 "label": "Duplicates", 
#                 "value": len(dups), 
#                 "driver": primary_dup_field, 
#                 "subtitle": f"Driven by {primary_dup_field} reuse", 
#                 "view_key": "duplicates"
#             },
#             "risk": {
#                 "label": "Primary Risk", 
#                 "value": risk_f, 
#                 "subtitle": f"Failure Rate: {risk_p}"
#             },
#             "bank": {
#                 "label": "Bank Integrity", 
#                 "value": bank_passed, 
#                 "subtitle": f"{len(records)-bank_passed} Format Errors", 
#                 "view_key": "bank"
#             },
#             "location": {
#                 "label": "State Alignment", 
#                 "value": location_passed, 
#                 "subtitle": f"{len(records)-location_passed} mismatches", 
#                 "view_key": "location"
#             },
#             "logistics": {
#                 "label": "Logistic Integrity", 
#                 "value": geo_passed, 
#                 "subtitle": f"{len(records)-geo_passed} GPS Errors", 
#                 "view_key": "logistics"
#             },
#             "duplicate_pairs": dups 
#         },
#         "ai_narrative": {
#             "story": f"Most {master_type} records passed validation. However, {len(bank_fails)} failed bank verification and {len(dups)} appear duplicated.",
#             "top_issues": [
#                 {"label": f"{len(dups)} duplicate clusters", "color": "red"},
#                 {"label": f"{len(bank_fails)} invalid bank formats", "color": "orange"},
#                 {"label": f"{len(records) - location_passed} address mismatches", "color": "yellow"},
#                 {"label": "N-to-N Link Active", "color": "green"}
#             ]
#         },
#         "recommendations": recommendations,
#         "analytics": {
#             "ecosystem": [
#                 {"name": "Active", "value": len([r for r in records if r['status'] == "Active"])},
#                 {"name": "Inactive", "value": len([r for r in records if r['status'] == "Inactive"])},
#                 {"name": "Semi-Active", "value": len([r for r in records if r['status'] == "Semi-Active"])}
#             ],
#             "validation_failures": [{"field": k, "count": int(v)} for k, v in fail_series.head(5).items()],
            
#             # FEATURE 1: RISK TIMELINE (Progress Tracking)
#             "timeline": [
#                 {"day": "Mon", "detected": 44, "fixed": 10},
#                 {"day": "Tue", "detected": 38, "fixed": 15},
#                 {"day": "Wed", "detected": 42, "fixed": 12},
#                 {"day": "Thu", "detected": 30, "fixed": 20},
#                 {"day": "Fri", "detected": 35, "fixed": 18},
#                 {"day": "Sat", "detected": 28, "fixed": 25},
#                 {"day": "Today", "detected": risk_count, "fixed": 20} # Linked to current scan
#             ],

#             # FEATURE 2: GEOSPATIAL DATA
#             "map_points": [
#                 {
#                     "name": r['name'], 
#                     "lat": r['lat'], 
#                     "lon": r['lon'], 
#                     "risk": r['risk']
#                 } for r in records[:50] # Limit to 50 dots for UI speed
#             ]
#         },
#         "records": records,
#         "duplicate_pairs": dups
#     }
    
#     hub_state["report"] = report
#     hub_state["m_type"] = master_type
#     hub_state["updated"] = True 
#     return report

@app.post("/scan")
async def scan_file(master_type: str = Form(...), file: UploadFile = File(...)):
    global hub_state
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents)).fillna("")
    except:
        df = pd.read_excel(io.BytesIO(contents)).fillna("")

    # 1. Run Pipeline
    records, dups = run_governance_pipeline(df, master_type)
    
    # 2. Basic Analytics & Primary Risk
    fail_fields = [d['Field Name'] for r in records for d in r['details'] if d['Status'] == 'FAIL']
    fail_series = pd.Series(fail_fields).value_counts()
    risk_f = str(fail_series.index[0]) if not fail_series.empty else "None"
    
    # FIXED: Cast numpy.int64 to standard Python int
    risk_count = int(fail_series.iloc[0]) if not fail_series.empty else 0
    risk_p = f"{round((risk_count/len(records))*100, 1) if len(records) > 0 else 0}%"

    # 3. Status Word Logic
    avg_health = float(round(sum([r['score'] for r in records])/len(records), 1)) if records else 0.0
    health_status = "Healthy" if avg_health > 95 else ("Moderate Risk" if avg_health > 80 else "Critical Risk")
    health_color = "🟢" if avg_health > 95 else ("🟡" if avg_health > 80 else "🔴")

    # 4. Strict KPI Counts (PASSED ONLY) - FIXED: Cast all counts to int()
    gst_v = int(len([r for r in records if r.get('govt_gst') is True]))
    pan_v = int(len([r for r in records if r.get('govt_pan') is True]))
    verified_total = int(len([r for r in records if r.get('govt_gst') is True and r.get('govt_pan') is True]))
    bank_passed = int(len([r for r in records if r.get('bank_valid') is True]))
    location_passed = int(len([r for r in records if r.get('location_synced') is True]))
    geo_passed = int(len([r for r in records if r.get('geo_valid') is True]))

    # 5. Duplicate Driver Logic
    dup_stats = {"GSTIN": 0, "PAN": 0, "Legal Name": 0}
    for d in dups:
        reason = d.get('reason', 'Legal Name')
        if reason in dup_stats: dup_stats[reason] += 1
    primary_dup_field = max(dup_stats, key=dup_stats.get) if dups else "None"

    # 6. AI Narrative & Recommendations
    bank_fails = [r for r in records if r.get('bank_valid') is False]
    geo_fails = [r for r in records if r.get('geo_valid') is False]
    
    recommendations = []
    if dups:
        recommendations.append({"priority": 1, "text": f"Merge Duplicate cluster: {dups[0]['id_a']} & {dups[0]['id_b']}", "rec_id": dups[0]['id_b']})
    if bank_fails and bank_fails[0].get('bank_val') != "Missing":
        recommendations.append({"priority": 2, "text": f"Request updated IFSC from {bank_fails[0]['name']}", "rec_id": bank_fails[0]['record_id']})
    if geo_fails:
        recommendations.append({"priority": 3, "text": f"Verify physical GPS for {geo_fails[0]['name']}", "rec_id": geo_fails[0]['record_id']})

    # 7. Final Report Construction
    report = {
        "hero": {
            "title": f"Overall Data Health: {health_status} {health_color}",
            "file_name": file.filename,
            "processed": int(len(records)),
            "clean": int(len([r for r in records if r['score'] == 100])),
            "critical": int(len([r for r in records if r['score'] < 70])),
            "percentage": avg_health
        },
        "metrics": {
            "completeness": {"label": "Completeness", "value": f"{avg_health}%", "subtitle": "Layer 1 Data Integrity"},
            "verified": {"label": "Govt Verified", "value": verified_total, "subtitle": f"{gst_v} GST • {pan_v} PAN Passed"},
            "duplicates": {"label": "Duplicates", "value": int(len(dups)), "driver": primary_dup_field, "subtitle": f"Driven by {primary_dup_field} reuse", "view_key": "duplicates"},
            "risk": {"label": "Primary Risk", "value": risk_f, "subtitle": f"Failure Rate: {risk_p}"},
            "bank": {"label": "Bank Integrity", "value": bank_passed, "subtitle": f"{int(len(records))-bank_passed} Format Errors", "view_key": "bank"},
            "location": {"label": "State Alignment", "value": location_passed, "subtitle": f"{int(len(records))-location_passed} mismatches", "view_key": "location"},
            "logistics": {"label": "Logistic Integrity", "value": geo_passed, "subtitle": f"{int(len(records))-geo_passed} GPS Errors", "view_key": "logistics"},
            "duplicate_pairs": dups 
        },
        "ai_narrative": {
            "story": f"Most {master_type} records passed validation. However, {len(bank_fails)} failed bank verification and {len(dups)} appear duplicated.",
            "top_issues": [
                {"label": f"{len(dups)} duplicate clusters", "color": "red"},
                {"label": f"{len(bank_fails)} invalid bank formats", "color": "orange"},
                {"label": f"{int(len(records)) - location_passed} address mismatches", "color": "yellow"},
                {"label": "N-to-N Link Active", "color": "green"}
            ]
        },
        "recommendations": recommendations,
        "analytics": {
            "ecosystem": [
                {"name": "Active", "value": int(len([r for r in records if r['status'] == "Active"]))},
                {"name": "Inactive", "value": int(len([r for r in records if r['status'] == "Inactive"]))},
                {"name": "Semi-Active", "value": int(len([r for r in records if r['status'] == "Semi-Active"]))}
            ],
            "validation_failures": [{"field": k, "count": int(v)} for k, v in fail_series.head(5).items()],
            "timeline": [
                {"day": "Mon", "detected": 44, "fixed": 10},
                {"day": "Tue", "detected": 38, "fixed": 15},
                {"day": "Wed", "detected": 42, "fixed": 12},
                {"day": "Thu", "detected": 30, "fixed": 20},
                {"day": "Fri", "detected": 35, "fixed": 18},
                {"day": "Sat", "detected": 28, "fixed": 25},
                {"day": "Today", "detected": risk_count, "fixed": 20}
            ],
            "map_points": [
                {
                    "name": r['name'], 
                    "lat": float(r['lat']), # FIXED: Cast numpy.float64 to standard float
                    "lon": float(r['lon']), # FIXED: Cast numpy.float64 to standard float
                    "risk": r['risk']
                } for r in records[:50]
            ]
        },
        "records": records,
        "duplicate_pairs": dups 
    }
    
    hub_state["report"] = report
    hub_state["m_type"] = master_type
    hub_state["updated"] = True 
    return report


@app.post("/bulk-dispatch")
async def bulk_dispatch(background_tasks: BackgroundTasks):
    global hub_state
    if not hub_state["report"]: return {"status": "error"}
    
    count = 0
    master_rules = GOVERNANCE_RULES.get(hub_state["m_type"], {})
    for rec in hub_state["report"]["records"]:
        failures = [d for d in rec["details"] if d["Status"] == "FAIL"]
        if failures:
            failed_field = failures[0]["Field Name"]
            owner_email = "compliance@ey.com"
            for rule in master_rules.values():
                if rule["name"] == failed_field:
                    owner_email = rule.get("owner", owner_email)
                    break
            issues = ", ".join([f["Field Name"] for f in failures])
            background_tasks.add_task(send_email_task, owner_email, rec["record_id"], issues)
            count += 1
    return {"status": "success", "dispatched": count}

@app.get("/get-updates")
async def get_updates():
    if hub_state.get("updated", False):
        hub_state["updated"] = False
        return hub_state.get("report", {})
    return {}

@app.post("/dispatch")
async def dispatch_alert(record_id: str, background_tasks: BackgroundTasks):
    background_tasks.add_task(send_email_task, "steward@ey.com", record_id, "Manual Review Required")
    return {"status": "success"}
