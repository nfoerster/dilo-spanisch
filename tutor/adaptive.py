"""Course-backed instructions shared by the two local models and the optional Codex mode."""
from course_reference import COURSE, glossary, normalize
from challenges import appropriate

LEVELS = ("basic", "normal", "plus")


def plan_for(job):
    """Treat the browser selection as an index, never as text for the system prompt."""
    c = job.get("coaching")
    value = c.get("plan") if isinstance(c, dict) else None
    if not isinstance(value, dict) or value.get("scene") != job["scene"] or c.get("digits"):
        return None
    scene, index = job["scene"], value.get("variant")
    choices = COURSE["missions"].get(scene, [])
    if type(index) is not int or not 0 <= index < (6 if scene == "profe" else len(choices)):
        return None
    target = choices[index] if choices else None
    words = glossary(job.get("words", []))
    known = value.get("known", [])
    # Derive prompt words from the local reference, never from free-form profile text.
    anchor = next((w for w in normalize(target["target"]).split()
                   if isinstance(value.get("anchor"), str) and w == normalize(value["anchor"])), "") if target else ""
    return {
        "mission": target,
        "index": index,
        "anchor": anchor,
        "known": [word for word in words if isinstance(known, list) and word in known[:6]][:2],
        "assisted": value.get("assisted") is True,
        "simplify": value.get("simplify") is True,
        "challenge": bool(target and job.get("level") == "plus" and value.get("challenge") is True
                          and not value.get("assisted") and not value.get("simplify")
                          and appropriate(scene,index,job.get("messages", []))),
    }


def switch_job(job, scene):
    # A German request to change scenes should get the same opening as selecting it in the UI.
    c = job["coaching"]
    routes = c.get("routes")
    config = routes.get(scene) if isinstance(routes, dict) else None
    altered = dict(job, scene=scene, words=[])
    if not isinstance(config, list) or len(config) != 2 or config[0] not in LEVELS:
        return altered
    return dict(altered, level=config[0], coaching={
        **c, "digits": False, "plan": {"scene": scene, "variant": config[1]}
    })


def guide_for(job, history, finish=False):
    plan = plan_for(job)
    if not plan:
        return ""
    mission = plan["mission"]
    instructions = ["THIS TURN: Use fictional details only. Do not ask for contact details, real documents or payment numbers."]
    if mission and job["scene"] != "libre":
        instructions.append("Traveller's aim (not your line): " + mission["goal"])
        if not history:
            instructions.append("Help them start with this question: " + mission["es"])
        elif plan["assisted"]:
            instructions.append("They just received help. Accept short answers. Use an easy follow-up on the same topic.")
        else:
            instructions.append("Respond to the actual answer, even if they choose something different.")
    if plan["anchor"] and not plan["challenge"] and not plan["simplify"]:
        instructions.append("Reuse the familiar word «" + plan["anchor"] + "» naturally in this new setting if relevant.")
    elif plan["known"] and not plan["simplify"] and not plan["challenge"]:
        instructions.append("Familiar expressions the traveller can use: " + " / ".join(plan["known"]) +
                            ". Create a chance to reuse one naturally. Do not speak for them or quiz them about the list.")
    if finish:
        instructions.append("End the encounter now. No question or new complication.")
    elif plan["simplify"] or job.get("level") == "basic":
        instructions.append("No surprise or new obstacle. Everyday Spanish. ONE short phrase or yes/no question. "
                            "Maximum eight words. Offer two choices if helpful.")
    elif plan["challenge"] and mission:
        instructions.append("Answer first. Introduce ONE complication in Spanish if still relevant. "
                            "Avoid contradicting facts or the traveller’s choices. " + mission["challenge"])
    elif job.get("level") == "plus":
        instructions.append("Invite a reason or a detail instead of a yes/no answer. No extra obstacle.")
    else:
        instructions.append("Ask for just one specific detail, using a familiar everyday verb.")
    return " ".join(instructions)
