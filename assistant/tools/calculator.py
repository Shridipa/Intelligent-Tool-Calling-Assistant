import ast
import operator

# Supported operators mapping
_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
    ast.USub: operator.neg,
}

def _eval(node):
    if isinstance(node, ast.Constant):
        return node.value
    if getattr(ast, "Num", None) and isinstance(node, getattr(ast, "Num")):
        return node.n
    if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
        left = _eval(node.left)
        right = _eval(node.right)
        return _OPS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in _OPS:
        operand = _eval(node.operand)
        return _OPS[type(node.op)](operand)
    raise ValueError("Unsupported expression")

def calculate(payload: dict) -> float:
    """Evaluate a simple arithmetic expression passed as ``payload['expr']``.
    Example payload: {"expr": "2 * (3 + 4)"}
    """
    expr = payload.get("expr")
    if not isinstance(expr, str):
        raise ValueError("'expr' must be a string")
    node = ast.parse(expr, mode="eval").body
    return _eval(node)
