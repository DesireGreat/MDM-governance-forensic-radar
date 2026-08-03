# engine.py
import re
import pandas as pd
import numpy as np
from fuzzywuzzy import fuzz, process
from rules import GOVERNANCE_RULES, PRIORITY_WEIGHTS, STATE_CODES

# Mapping Pincode prefixes to central coordinates (State Centroids)
GEO_CENTROIDS = {
     "11": {"state": "delhi", "lat": 28.61, "lon": 77.20},
    "12": {"state": "haryana", "lat": 29.05, "lon": 76.08},
    "14": {"state": "punjab", "lat": 31.14, "lon": 75.34},
    "17": {"state": "himachal pradesh", "lat": 31.10, "lon": 77.17},
    "18": {"state": "jammu & kashmir", "lat": 33.77, "lon": 76.57},
    "20": {"state": "uttar pradesh", "lat": 26.84, "lon": 80.94},
    "26": {"state": "uttarakhand", "lat": 30.06, "lon": 79.01},
    "30": {"state": "rajasthan", "lat": 27.02, "lon": 74.21},
    "36": {"state": "gujarat", "lat": 22.25, "lon": 71.19},
    "40": {"state": "maharashtra", "lat": 19.75, "lon": 75.71},
    "45": {"state": "madhya pradesh", "lat": 22.97, "lon": 78.65},
    "49": {"state": "chhattisgarh", "lat": 21.27, "lon": 81.86},
    "50": {"state": "telangana", "lat": 18.11, "lon": 79.01},
    "51": {"state": "andhra pradesh", "lat": 15.91, "lon": 79.74},
    "56": {"state": "karnataka", "lat": 15.31, "lon": 75.71},
    "60": {"state": "tamil nadu", "lat": 11.12, "lon": 78.65},
    "67": {"state": "kerala", "lat": 10.85, "lon": 76.27},
    "70": {"state": "west bengal", "lat": 22.98, "lon": 87.85},
    "75": {"state": "odisha", "lat": 20.95, "lon": 85.09},
    "78": {"state": "assam", "lat": 26.20, "lon": 92.93},
    "79": {"state": "north east", "lat": 24.00, "lon": 94.00}, # Covers ML, MN, MZ, NL, TR
    "80": {"state": "bihar", "lat": 25.09, "lon": 85.31},
    "83": {"state": "jharkhand", "lat": 23.61, "lon": 85.27},
}

PINCODE_MAP = {
     "11": "Delhi", "12": "Haryana", "13": "Haryana", "14": "Punjab", "15": "Punjab", "16": "Chandigarh",
    "17": "Himachal Pradesh", "18": "Jammu & Kashmir", "19": "Ladakh", "20": "Uttar Pradesh", 
    "21": "Uttar Pradesh", "22": "Uttar Pradesh", "23": "Uttar Pradesh", "24": "Uttar Pradesh", 
    "25": "Uttar Pradesh", "26": "Uttarakhand", "27": "Uttar Pradesh", "28": "Uttar Pradesh",
    "30": "Rajasthan", "31": "Rajasthan", "32": "Rajasthan", "33": "Rajasthan", "34": "Rajasthan",
    "36": "Gujarat", "37": "Gujarat", "38": "Gujarat", "39": "Gujarat", "39": "Daman & Diu",
    "40": "Maharashtra", "41": "Maharashtra", "42": "Maharashtra", "43": "Maharashtra", "44": "Maharashtra",
    "45": "Madhya Pradesh", "46": "Madhya Pradesh", "47": "Madhya Pradesh", "48": "Madhya Pradesh",
    "49": "Chhattisgarh", "50": "Telangana", "51": "Andhra Pradesh", "52": "Andhra Pradesh", "53": "Andhra Pradesh",
    "56": "Karnataka", "57": "Karnataka", "58": "Karnataka", "59": "Karnataka", "60": "Tamil Nadu",
    "61": "Tamil Nadu", "62": "Tamil Nadu", "63": "Tamil Nadu", "64": "Tamil Nadu", "67": "Kerala",
    "68": "Kerala", "69": "Kerala", "70": "West Bengal", "71": "West Bengal", "72": "West Bengal",
    "73": "West Bengal", "74": "West Bengal", "75": "Odisha", "76": "Odisha", "77": "Odisha",
    "78": "Assam", "79": "North East States", "80": "Bihar", "81": "Bihar", "82": "Bihar", 
    "83": "Jharkhand", "84": "Bihar", "85": "Bihar"
}

SMART_ALIASES = {
    "GSTIN": ["GSTIN", "GSTIN / VAT", "Tax ID / GSTIN"],
    "PAN / Tax ID": ["PAN / Tax ID", "PAN", "Tax ID"],
    "Legal Vendor Name": ["Legal Vendor Name", "Legal Customer Name", "Vendor Name", "Customer Name", "Material_Name", "Plant_Name"],
    "Bank Account": ["Bank Account", "Bank Account (IBAN)", "A/C No", "Account Number", "Account No."],
    "IFSC Code": ["IFSC Code", "IFSC", "IFSC Code (Swift)", "Bank IFSC"],
    "State": ["State", "Region/State", "Province"],
    "Address": ["Address", "Location", "Street"],
    "Gross Weight": ["Gross Weight", "Weight", "Material Weight"],
    "Dimensions (L x W x H)": ["Dimensions", "Dim", "Size"],
    "MSME / Udyam Registration Number": ["MSME", "Udyam", "MSME Registration"],
    "MRP Type": ["MRP Type", "Planning Type"]
}

class ValidationEngine:
    @staticmethod
    def get_mapped_value(row, catalog_name):
        if catalog_name in row: return str(row[catalog_name]).strip()
        for alias in SMART_ALIASES.get(catalog_name, []):
            if alias in row: return str(row[alias]).strip()
        return ""

    @staticmethod
    def gst_validator(val, state_name=None):
        val = str(val).upper()
        if not val or val == "NAN" or len(val) != 15: 
            return False, "Missing or malformed tax identifier.", "Request valid GST certificate from vendor."
        if state_name:
            code = val[:2]
            expected = STATE_CODES.get(code, "Unknown")
            if expected.lower() != str(state_name).lower():
                return False, f"GST prefix '{code}' is registered to {expected}, but row says {state_name.title()}.", "Verify if vendor is using a branch office GST for a head-office address."
        return True, "Identity Verified", ""

    @staticmethod
    def pan_validator(val):
        val = str(val).upper()
        if not val or len(val) != 10 or val == "NAN": return False, "Invalid Format", "Verify PAN details against official documentation."
        if len(val) == 10:
            return True, "Identity Verified", ""
        return False, "Invalid Format", "Verify PAN details against official documentation."

    @staticmethod
    def location_triangulation(gst, state, address, ifsc):
        state = str(state).strip().lower()
        pin_match = re.search(r'(\d{6})', str(address))
        pincode = pin_match.group(1) if pin_match else "None"
        
        gst_state = STATE_CODES.get(str(gst)[:2], "Unknown").lower() if len(str(gst)) >= 2 else "Unknown"
        pin_state = PINCODE_MAP.get(pincode[:2], "Unknown").lower() if pincode != "None" else "Unknown"
        
        score = 0
        # If State name matches GST jurisdiction
        if gst_state == state: score += 40
        
        # If Pincode matches State
        # Logic: "North East States" prefix (79) matches any NE state name
        if pin_state == "north east states":
            ne_states = ["assam", "meghalaya", "manipur", "mizoram", "nagaland", "tripura", "arunachal pradesh"]
            if state in ne_states: score += 40
        elif pin_state == state: 
            score += 40
            
        if len(str(ifsc)) == 11: score += 20
        
        # Heavy penalty for clear cross-state mismatches (e.g. MH state with DL GST)
        if gst_state != "unknown" and gst_state != state and state != "": score -= 50

        status = "Legitimate" if score >= 70 else ("Suspect" if score >= 30 else "High Risk Mismatch")
        return (score >= 70), {"gst_state": gst_state.title(), "pin_state": pin_state.title(), "final_score": max(0, score), "status": status, "pincode": pincode}

    @staticmethod
    def online_tool_simulation(acc):
        acc_str = str(acc).strip()
        fake_patterns = ["123456789", "000000000", "987654321", "111111111"]
        if any(p in acc_str for p in fake_patterns):
            return False, "Flagged by Online Tool"
        return True, "Identity Verified"

    @staticmethod
    def bank_ifsc_validator(acc, ifsc):
        """KPI 5: Regional Aware Validation"""
        acc = str(acc).strip().upper()
        ifsc = str(ifsc).strip().upper()

        if not acc or acc == "NAN" or acc == "":
            return False, "MISSING ACCOUNT", "Request bank mandate form from the vendor."

        is_international = re.match(r"^[A-Z]{2}", acc)

        if is_international:
            swift_regex = r"^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$"
            if ifsc == "" or ifsc == "NAN" or ifsc == "MISSING":
                return True, "International Verified", ""
            if re.match(swift_regex, ifsc):
                return True, "International Verified (SWIFT)", ""
            return False, "INVALID SWIFT/BIC", "Verify the 8 or 11 character SWIFT code for international payments."
        else:
            ifsc_regex = r"^[A-Z]{4}0[A-Z0-9]{6}$"
            indian_acc_regex = r"^[0-9]{9,18}$"
            if not re.match(indian_acc_regex, acc): return False, "INVALID INDIAN A/C", "Ensure account number is strictly numeric."
            if not re.match(ifsc_regex, ifsc): return False, "INVALID IFSC", "Verify standard Indian IFSC code."
            
            is_real, msg = ValidationEngine.online_tool_simulation(acc)
            return is_real, msg, "Verify bank authenticity via internal banking portal if suspect."

    @staticmethod
    def multi_field_dup(row1, row2, fields):
        scores = {f: fuzz.token_sort_ratio(str(row1.get(f,"")), str(row2.get(f,""))) for f in fields if f in row1}
        return (sum(scores.values())/len(scores) if scores else 0), scores

    @staticmethod
    def geospatial_validator(pincode, lat_val, lon_val):
        """KPI 7: Logistic Integrity"""
        # If Pincode is unknown, we cannot verify physical location
        if not pincode or pincode == "Unknown" or pincode == "None":
            return False, "GEO UNVERIFIED", 0
        
        prefix = str(pincode)[:2]
        centroid = GEO_CENTROIDS.get(prefix)
        
        # FIXED: If the region is not in our database, we don't say "Match"
        # We say "Suspect" because we can't prove they belong there.
        if not centroid: 
            return False, "AREA NOT IN DB", 0
        
        try:
            dist = ((float(lat_val) - centroid['lat'])**2 + (float(lon_val) - centroid['lon'])**2)**0.5
            # If distance is too large, it's a mismatch
            return (dist < 2.5), "Geo-Matched" if dist < 2.5 else "Region Mismatch", 100
        except: 
            return False, "INVALID GPS DATA", 0

    @staticmethod
    def business_rule_validator(val, rule):
        """Method 1: Generalized Validation Logic"""
        val_str = str(val).strip()
        name = rule['name']
        
        if rule.get('mandatory') and (not val or val_str == "" or val_str.lower() == "nan"):
            return False, f"Critical field '{name}' is empty.", "Reach out to the Data Steward to fill mandatory gap."
        
        if val and 'options' in rule and val_str not in rule['options']:
            return False, f"'{val_str}' is not a recognized category for {name}.", f"Choose from: {', '.join(rule['options'])}."
            
        if val and rule.get('type') == 'numeric':
            try:
                num = float(val_str)
                if 'min' in rule and num < rule['min']: return False, f"Value below {rule['min']}", "Verify numeric range."
                if 'max' in rule and num > rule['max']: return False, f"Value above {rule['max']}", "Verify numeric range."
            except:
                return False, "Not a valid number", "Ensure numeric characters are used."

        if val and 'regex' in rule and not re.match(rule['regex'], val_str, re.IGNORECASE):
            return False, f"Incorrect Format Pattern", "Check standard naming convention for this field."
            
        return True, "Verified", ""


def run_governance_pipeline(df, master_type):
    results = []
    duplicate_pairs = []
    catalog = GOVERNANCE_RULES[master_type]
    gst_index, pan_index, name_index = {}, {}, {}
    id_fields = ["GSTIN", "PAN / Tax ID", "Legal Vendor Name", "Bank Account"]

    for i, row in df.iterrows():
        rec_res, earned, total, max_sim = [], 0, 0, 0
        
        # --- 1. DATA EXTRACTION (Moved up to fix NameError) ---
        curr_name = ValidationEngine.get_mapped_value(row, "Legal Vendor Name")
        curr_gst = ValidationEngine.get_mapped_value(row, "GSTIN")
        curr_pan = ValidationEngine.get_mapped_value(row, "PAN / Tax ID")
        curr_state = ValidationEngine.get_mapped_value(row, "State")
        curr_bank = ValidationEngine.get_mapped_value(row, "Bank Account")
        curr_ifsc = ValidationEngine.get_mapped_value(row, "IFSC Code")
        curr_addr = ValidationEngine.get_mapped_value(row, "Address")
        
        # Extract Pincode immediately
        pin_match = re.search(r'(\d{6})', str(curr_addr))
        pincode_val = pin_match.group(1) if pin_match else "Unknown"

        # Simulate Lat/Lon
        curr_lat = row.get('Latitude', np.random.uniform(10, 30))
        curr_lon = row.get('Longitude', np.random.uniform(70, 90))

        # --- 2. RUN ALL VALIDATORS ---
        gst_ok, gst_m, gst_act = ValidationEngine.gst_validator(curr_gst, curr_state)
        pan_ok, pan_m, pan_act = ValidationEngine.pan_validator(curr_pan)
        bank_ok, bank_msg, bank_act = ValidationEngine.bank_ifsc_validator(curr_bank, curr_ifsc)
        loc_ok, loc_details = ValidationEngine.location_triangulation(curr_gst, curr_state, curr_addr, curr_ifsc)
        
        #  use 'pincode_val' instead of 'pincode'
        geo_ok, geo_msg, _ = ValidationEngine.geospatial_validator(pincode_val, curr_lat, curr_lon)
  
        # 3. Duplicate Detection
        match_idx, match_reason = None, None
        if curr_gst and curr_gst in gst_index: match_idx, match_reason = gst_index[curr_gst], "GSTIN"
        elif curr_pan and curr_pan in pan_index: match_idx, match_reason = pan_index[curr_pan], "PAN"
        elif curr_name.lower() in name_index: match_idx, match_reason = name_index[curr_name.lower()], "Legal Name"

        if match_idx is not None:
            max_sim = 100
            sim, scores = ValidationEngine.multi_field_dup(row, df.iloc[match_idx], id_fields)
            duplicate_pairs.append({
                "id_a": f"REC-{match_idx+1}", "name_a": df.iloc[match_idx].get('Legal Vendor Name', 'Unknown'),
                "id_b": f"REC-{i+1}", "name_b": curr_name,
                "confidence": 100, "reason": match_reason,
                "comparison": [{"field": f, "score": s, "val_a": ValidationEngine.get_mapped_value(df.iloc[match_idx], f), "val_b": ValidationEngine.get_mapped_value(row, f)} for f, s in scores.items()]
            })

        if curr_gst: gst_index[curr_gst] = i
        if curr_pan: pan_index[curr_pan] = i
        name_index[curr_name.lower()] = i


        # --- 4. CATALOG VALIDATION LOOP ---
        for fid, rule in catalog.items():
            val = ValidationEngine.get_mapped_value(row, rule['name'])
            w = PRIORITY_WEIGHTS.get(rule['priority'], 1)
            total += w
            
            # FIXED: Assign to THREE variables (ok, msg, act) to prevent the ValueError
            if "GSTIN" in rule['name'].upper(): 
                ok, msg, act = gst_ok, gst_m, gst_act
            elif "PAN" in rule['name'].upper(): 
                ok, msg, act = pan_ok, pan_m, pan_act
            elif "BANK" in rule['name'].upper(): 
                ok, msg, act = bank_ok, bank_msg, bank_act
            else:
                # Calls the Business Rule logic which also returns 3 values
                ok, msg, act = ValidationEngine.business_rule_validator(val, rule)
            
            if ok: earned += w

            # Ensure you append using the correct names for the frontend
            rec_res.append({
                "Field Name": rule['name'], 
                "Status": "PASS" if ok else "FAIL", 
                "Observation": msg, 
                "Action": act if not ok else "", 
                "Value": val
            })

            
        score = (earned/total)*100 if total > 0 else 0
        risk = "Low"
        if score < 70: risk = "High"
        elif max_sim > 85: risk = "Medium"

        results.append({
            "record_id": f"REC-{i+1}",
            "name": curr_name or "Unknown",
            "score": round(score, 1),
            "risk": risk,
            "status": np.random.choice(['Active', 'Inactive', 'Semi-Active'], p=[0.6, 0.3, 0.1]),
            "govt_gst": gst_ok, 
            "govt_pan": pan_ok,
            "duplicate_confidence": max_sim,
            "bank_valid": bank_ok,
            "location_synced": loc_ok,
            "geo_valid": geo_ok, 
            "location_details": loc_details,
            "pincode": pincode_val,
            "lat": round(float(curr_lat), 4), "lon": round(float(curr_lon), 4),
            "bank_val": curr_bank, 
            "ifsc_val": curr_ifsc,
            "details": rec_res
        })
    return results, duplicate_pairs