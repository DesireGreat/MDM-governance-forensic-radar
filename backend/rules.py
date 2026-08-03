# rules.py

# Data Health Scoring Framework Weights
SCORING_WEIGHTS = {
    "MANDATORY_MISSING": -10,  # Penalty for missing a red field
    "FORMAT_MISMATCH": -5,     # Penalty for wrong regex
    "INVALID_OPTION": -5,      # Penalty for wrong dropdown value
    "HIGH_PRIORITY_WEIGHT": 3,
    "MEDIUM_PRIORITY_WEIGHT": 2,
    "LOW_PRIORITY_WEIGHT": 1
}

# NEW: State Mapping for GST Validation
STATE_CODES = {
    "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh",
    "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
    "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur",
    "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal",
    "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat",
    "26": "Dadra & Nagar Haveli and Daman & Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
    "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry",
    "35": "Andaman & Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh"
}


# Unified Governance Catalog with N-to-N Owner Paths
GOVERNANCE_RULES = {
    "Vendor Master": {
        "VM-01": {"name": "Vendor Code", "mandatory": True, "category": "Mandatory", "regex": r"^V[0-9]{8}$", "priority": "High", "owner": "mdm_admin@ey.com"},
        "VM-02": {"name": "Legal Vendor Name", "mandatory": True, "category": "Mandatory", "priority": "High", "owner": "procurement@ey.com"},
        "VM-03": {"name": "PAN / Tax ID", "mandatory": True, "category": "Mandatory", "regex": r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", "priority": "High", "owner": "finance_tax@ey.com"},
        "VM-04": {"name": "Bank Account", "mandatory": True, "category": "Mandatory", "priority": "High", "owner": "finance_ap@ey.com"},
        "VM-05": {"name": "Payment Terms", "mandatory": True, "category": "Mandatory", "priority": "Medium", "owner": "finance_ap@ey.com"},
        "VM-08": {"name": "Address", "mandatory": True, "category": "Common", "priority": "Medium", "owner": "procurement@ey.com"},
        "VM-09": {"name": "Contact Email", "mandatory": False, "category": "Common", "priority": "Low", "owner": "procurement@ey.com"},
        "VM-13": {"name": "GSTIN", "mandatory": True, "category": "External", "regex": r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", "priority": "High", "owner": "tax_desk@ey.com"},
        "VM-19": {"name": "Tier Classification", "mandatory": True, "category": "Specific", "options": ["1", "2", "3"], "priority": "High", "owner": "procurement@ey.com"},
        "VM-20": {"name": "State", "mandatory": True, "category": "Mandatory", "priority": "Medium", "owner": "compliance@ey.com"},
        "VM-22": {"name": "IFSC Code", "mandatory": True, "category": "Specific", "priority": "High", "owner": "finance_ap@ey.com"},
        # --- EXTENSION SET ---
        "VM-28": {"name": "MSME / Udyam Registration Number", "mandatory": False, "category": "External", "regex": r"^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$", "priority": "Medium", "owner": "procurement@ey.com"},
        "VM-29": {"name": "Payment Status", "mandatory": False, "category": "Common", "options": ["Active", "On Hold", "Blocked"], "priority": "Medium", "owner": "finance@ey.com"},
        "VM-31": {"name": "Vendor Segment", "mandatory": False, "category": "Common", "options": ["Strategic", "Preferred", "Approved", "Transactional"], "priority": "Medium", "owner": "procurement@ey.com"},
        "VM-32": {"name": "Ownership Type", "mandatory": False, "category": "Common", "options": ["Proprietorship", "Partnership", "Pvt Ltd", "Public Ltd", "LLP"], "priority": "Low", "owner": "procurement@ey.com"}
    },
    "Customer Master": {
        "CM-01": {"name": "Customer Code", "mandatory": True, "category": "Mandatory", "regex": r"^C[0-9]{7}$", "priority": "High", "owner": "it_support@ey.com"},
        "CM-02": {"name": "Legal Customer Name", "mandatory": True, "category": "Mandatory", "priority": "High", "owner": "sales_ops@ey.com"},
        "CM-03": {"name": "Tax ID / GSTIN", "mandatory": True, "category": "Mandatory", "regex": r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", "priority": "High", "owner": "tax_desk@ey.com"},
        "CM-06": {"name": "Credit Limit", "mandatory": True, "category": "Mandatory", "type": "numeric", "max": 500000, "priority": "High", "owner": "credit_risk@ey.com"},
        "CM-09": {"name": "Currency", "mandatory": False, "category": "Common", "regex": r"^[A-Z]{3}$", "priority": "Medium", "owner": "finance_ar@ey.com"},
        "CM-20": {"name": "State", "mandatory": True, "category": "Mandatory", "priority": "Medium", "owner": "compliance@ey.com"}
    },
    "Plant Master": {
        "PLT-01": {"name": "Plant_ID", "mandatory": True, "category": "Mandatory", "priority": "High", "owner": "it_ops@ey.com"},
        "PLT-02": {"name": "Mfg_License_No", "mandatory": True, "category": "Mandatory", "priority": "High", "owner": "compliance@ey.com"},
        "PLT-03": {"name": "License_Validity", "mandatory": True, "category": "Mandatory", "type": "date", "priority": "High", "owner": "compliance@ey.com"},
        "PLT-04": {"name": "Audit_Status", "mandatory": True, "category": "Common", "options": ["Pass", "Observations", "Fail"], "priority": "Medium", "owner": "qa_head@ey.com"},
        "PLT-05": {"name": "Type_of_Plant", "mandatory": True, "category": "Common", "options": ["Manufacturing", "Warehouse", "Distribution", "R&D"], "priority": "Medium", "owner": "ops_head@ey.com"},
    },
    
    "Material Master": {
        "MAT-01": {"name": "Material_ID", "mandatory": True, "category": "Mandatory", "regex": r"^MAT-[0-9]{4}$", "priority": "High", "owner": "mdm_team@ey.com"},
        "MAT-02": {"name": "Approval_Status", "mandatory": True, "category": "Mandatory", "options": ["Approved", "Quarantine", "Rejected"], "priority": "High", "owner": "qa_lab@ey.com"},
        "MAT-03": {"name": "Potency_Spec_%", "mandatory": False, "category": "Specific", "type": "numeric", "min": 90, "max": 100, "priority": "Medium", "owner": "qc_chemist@ey.com"},
        "MAT-04": {"name": "Shelf_Life_Months", "mandatory": True, "category": "Specific", "type": "numeric", "min": 0, "priority": "Medium", "owner": "supply_chain@ey.com"},
        "MM-24": {
            "name": "Gross Weight", 
            "mandatory": True, "category": "Common", "priority": "Medium",
            "type": "numeric", "min": 0,
            "owner": "logistics@ey.com"
        },
        "MM-25": {
            "name": "Dimensions (L x W x H)", 
            "mandatory": False, "category": "Common", "priority": "Low",
            "regex": r"^\d+(\.\d+)?\s*x\s*\d+(\.\d+)?\s*x\s*\d+(\.\d+)?$", # Matches "20 x 10 x 5"
            "owner": "logistics@ey.com"
        },
        "MM-26": {
            "name": "MRP Type", 
            "mandatory": True, "category": "Common", "priority": "High",
            "options": ["PD", "VB", "ND", "MO", "M1"],
            "owner": "prod_planning@ey.com"
        }
    }
}

PRIORITY_WEIGHTS = {"High": 3, "Medium": 2, "Low": 1}