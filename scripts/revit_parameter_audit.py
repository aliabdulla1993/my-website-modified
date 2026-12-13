"""
Revit Structural Parameter Audit (Dynamo / pyRevit Starter)
-----------------------------------------------------------
Checks structural framing and foundation elements for missing key parameters
(e.g. Mark, Comments, or structural material) so BIM QA issues are flagged early.
"""

try:
    import clr  # type: ignore
    clr.AddReference("RevitAPI")
    from Autodesk.Revit.DB import BuiltInCategory, FilteredElementCollector  # type: ignore
except ImportError:
    BuiltInCategory = None
    FilteredElementCollector = None


def audit_missing_parameters(elements, parameter_names=("Mark", "Comments")):
    """Return a list of (element_id, missing_params) for any element missing values."""
    flagged = []
    for el in elements:
        missing = []
        for name in parameter_names:
            param = el.LookupParameter(name)
            val = param.AsString() if param else None
            if not val or not val.strip():
                missing.append(name)
        if missing:
            flagged.append((el.Id.IntegerValue, missing))
    return flagged


if __name__ == "__main__":
    print("Dynamo / pyRevit structural parameter audit template ready.")
