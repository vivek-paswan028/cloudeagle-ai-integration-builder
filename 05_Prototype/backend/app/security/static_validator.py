import ast
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List

BANNED_CALLS = {
    "eval",
    "exec",
    "compile",
    "__import__",
    "breakpoint",
}

BANNED_IMPORTS = {
    "subprocess",
    "pty",
    "ctypes",
    "pickle",
    "marshal",
    "telnetlib",
    "ftplib",
}

BANNED_ATTR_CALLS = {
    ("os", "system"),
    ("os", "popen"),
    ("os", "spawnl"),
    ("os", "spawnv"),
    ("os", "execv"),
    ("shutil", "rmtree"),
}


def validate_python_module(filename: str, code: str) -> Dict[str, Any]:
    """
    Deterministic validation for AI-generated Python modules:
    1. Python AST syntax check
    2. Banned dangerous API / import static security scan
    3. Ruff linter check (when ruff binary is available)
    """
    issues: List[Dict[str, str]] = []

    # 1. Syntax check via Python AST
    try:
        tree = ast.parse(code, filename=filename)
    except SyntaxError as exc:
        return {
            "filename": filename,
            "status": "failed",
            "syntax_valid": False,
            "security_valid": False,
            "lint_valid": False,
            "issues": [
                {
                    "severity": "error",
                    "rule": "AST_SYNTAX_ERROR",
                    "message": f"Line {exc.lineno}: {exc.msg}",
                }
            ],
        }

    # 2. Security AST scan
    security_valid = True
    is_test_file = filename.startswith("tests/") or filename.startswith("test_")

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root_pkg = alias.name.split(".")[0]
                if root_pkg in BANNED_IMPORTS:
                    security_valid = False
                    issues.append(
                        {
                            "severity": "error",
                            "rule": "SECURITY_BANNED_IMPORT",
                            "message": f"Line {node.lineno}: Disallowed import '{alias.name}'",
                        }
                    )
        elif isinstance(node, ast.ImportFrom) and node.module:
            root_pkg = node.module.split(".")[0]
            if root_pkg in BANNED_IMPORTS:
                security_valid = False
                issues.append(
                    {
                        "severity": "error",
                        "rule": "SECURITY_BANNED_IMPORT",
                        "message": f"Line {node.lineno}: Disallowed import from '{node.module}'",
                    }
                )
        elif isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in BANNED_CALLS:
                security_valid = False
                issues.append(
                    {
                        "severity": "error",
                        "rule": "SECURITY_BANNED_CALL",
                        "message": f"Line {node.lineno}: Disallowed call '{node.func.id}()'",
                    }
                )
            elif isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Name):
                pair = (node.func.value.id, node.func.attr)
                if pair in BANNED_ATTR_CALLS:
                    security_valid = False
                    issues.append(
                        {
                            "severity": "error",
                            "rule": "SECURITY_BANNED_ATTR_CALL",
                            "message": f"Line {node.lineno}: Disallowed call '{pair[0]}.{pair[1]}()'",
                        }
                    )
        elif isinstance(node, ast.Constant) and isinstance(node.value, str) and not is_test_file:
            val = node.value
            if val.startswith("eyJ") and len(val) > 40:
                security_valid = False
                issues.append(
                    {
                        "severity": "error",
                        "rule": "HARDCODED_SECRET",
                        "message": f"Line {node.lineno}: Potential hardcoded JWT/Bearer token detected.",
                    }
                )

    # 3. Ruff static analysis check
    lint_valid = True
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            target = Path(tmpdir) / Path(filename).name
            target.write_text(code, encoding="utf-8")
            proc = subprocess.run(
                ["ruff", "check", "--select", "E9,F63,F7,F82,F401", str(target)],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if proc.returncode != 0:
                lint_valid = False
                for line in (proc.stdout or proc.stderr).strip().splitlines()[:5]:
                    if line.strip():
                        issues.append(
                            {
                                "severity": "warning",
                                "rule": "RUFF_STATIC_CHECK",
                                "message": line.strip(),
                            }
                        )
    except FileNotFoundError:
        # Ruff not installed in runtime environment; AST validation still ran
        pass
    except Exception as exc:
        issues.append(
            {
                "severity": "warning",
                "rule": "RUFF_SKIPPED",
                "message": f"Ruff check skipped: {exc}",
            }
        )

    hard_errors = [i for i in issues if i["severity"] == "error"]
    status = "passed" if not hard_errors and lint_valid else ("warning" if not hard_errors else "failed")

    return {
        "filename": filename,
        "status": status,
        "syntax_valid": True,
        "security_valid": security_valid,
        "lint_valid": lint_valid,
        "issues": issues,
    }
