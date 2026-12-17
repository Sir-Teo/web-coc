"""Named SC6 controls in source coordinates."""


def placements(ui, clip_id, frame=0):
    """Read the requested frame only. Nested stretchable artwork is left untouched."""
    clip = ui.clip(clip_id)
    result = {}
    for slot, transform, _ in clip['frames'][frame]:
        name = clip['names'][slot]
        if not name:
            continue
        child = clip['children'][slot]
        matrix = ui.matrix(clip['bank'], transform)
        x, y = matrix[:2, 2]
        entry = dict(id=child, x=round(float(x), 2), y=round(float(y), 2))
        if child in ui.textfields:
            left, top, right, bottom = ui.text_field(child)['bounds']
            entry['bounds'] = [round(float(px), 2) for ax, ay in
                               ((left, top), (right, bottom))
                               for px in (matrix @ [ax, ay, 1])[:2]]
        result[name] = entry
    return result
