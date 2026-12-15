import json
import shutil
import sys
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
ROOT_DIR = CURRENT_DIR.parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

from config import SQL_FILE  # noqa: E402
from generator import Generator  # noqa: E402

PROVINCE_PATTERNS = [
    "北京市",
    "天津市",
    "上海市",
    "重庆市",
    "河北省",
    "山西省",
    "辽宁省",
    "吉林省",
    "黑龙江省",
    "江苏省",
    "浙江省",
    "安徽省",
    "福建省",
    "江西省",
    "山东省",
    "河南省",
    "湖北省",
    "湖南省",
    "广东省",
    "海南省",
    "四川省",
    "贵州省",
    "云南省",
    "陕西省",
    "甘肃省",
    "青海省",
    "内蒙古自治区",
    "广西壮族自治区",
    "西藏自治区",
    "宁夏回族自治区",
    "新疆维吾尔自治区",
    "香港特别行政区",
    "澳门特别行政区",
    "台湾省",
]

FUZZY_PROVINCES = [
    ("上海", "上海市"),
    ("北京", "北京市"),
    ("天津", "天津市"),
    ("重庆", "重庆市"),
    ("江苏", "江苏省"),
    ("浙江", "浙江省"),
    ("广东", "广东省"),
    ("河南", "河南省"),
    ("四川", "四川省"),
    ("湖北", "湖北省"),
    ("湖南", "湖南省"),
    ("福建", "福建省"),
    ("安徽", "安徽省"),
    ("山东", "山东省"),
    ("河北", "河北省"),
    ("山西", "山西省"),
    ("云南", "云南省"),
    ("贵州", "贵州省"),
    ("陕西", "陕西省"),
    ("甘肃", "甘肃省"),
    ("辽宁", "辽宁省"),
    ("吉林", "吉林省"),
    ("黑龙江", "黑龙江省"),
    ("海南", "海南省"),
    ("内蒙古", "内蒙古自治区"),
    ("广西", "广西壮族自治区"),
    ("西藏", "西藏自治区"),
    ("新疆", "新疆维吾尔自治区"),
    ("宁夏", "宁夏回族自治区"),
    ("香港", "香港特别行政区"),
    ("澳门", "澳门特别行政区"),
    ("台湾", "台湾省"),
]

PB_DISTANCES = [
    ("5K", 4.8, 5.5),
    ("10K", 9.5, 11.0),
    ("Half Marathon", 20.0, 22.5),
    ("Marathon", 41.0, 44.0),
]


def parse_moving_time(time_str: str | None) -> int:
    if not time_str:
        return 0
    raw = str(time_str).strip()
    days = 0
    if ", " in raw:
        day_part, raw = raw.split(", ", 1)
        try:
            days = int(day_part.split()[0])
        except ValueError:
            days = 0
    parts = [int(float(p)) for p in raw.split(":")]
    if len(parts) == 3:
        secs = parts[0] * 3600 + parts[1] * 60 + parts[2]
    elif len(parts) == 2:
        secs = parts[0] * 60 + parts[1]
    else:
        secs = parts[0]
    return days * 86400 + secs


def extract_province(loc: str | None) -> str | None:
    if not loc or loc == "None":
        return None
    if loc.startswith("{"):
        try:
            data = json.loads(loc.replace("'", '"').replace("None", "null"))
            if data.get("country") == "中国" and data.get("province"):
                return str(data["province"])
        except Exception:  # noqa: BLE001
            pass
        return None
    for p in PROVINCE_PATTERNS:
        if p in loc:
            return p
    for key, val in FUZZY_PROVINCES:
        if key in loc:
            return val
    return None


def extract_country(loc: str | None) -> str | None:
    if not loc or loc == "None":
        return None
    if loc.startswith("{"):
        try:
            data = json.loads(loc.replace("'", '"').replace("None", "null"))
            if data.get("country"):
                return str(data["country"])
        except Exception:  # noqa: BLE001
            pass
        return None
    if "泰国" in loc:
        return "泰国"
    if "日本" in loc:
        return "日本"
    return "中国"


def get_week_key(dt: datetime) -> str:
    year_start = datetime(dt.year, 1, 1)
    # Match JS getDay(): Sun=0, Mon=1..Sat=6
    start_js_day = (year_start.weekday() + 1) % 7
    week_num = ((dt - year_start).days + start_js_day) // 7
    return f"{dt.year}-{week_num}"


def to_meta(act: dict) -> dict:
    poly = act.get("summary_polyline") or ""
    meta = {k: v for k, v in act.items() if k != "summary_polyline"}
    meta["has_polyline"] = len(poly) > 20
    return meta


def compute_streaks(activities: list[dict]) -> dict:
    if not activities:
        return {
            "currentStreak": 0,
            "longestStreak": 0,
            "currentWeekStreak": 0,
            "longestWeekStreak": 0,
        }

    now = datetime.now()
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")

    sorted_dates = sorted(
        {a["start_date_local"][:10] for a in activities if a.get("start_date_local")},
        reverse=True,
    )

    current_streak = 0
    if sorted_dates and sorted_dates[0] in (today_str, yesterday_str):
        expected = datetime.strptime(sorted_dates[0], "%Y-%m-%d").date()
        for date_str in sorted_dates:
            if date_str == expected.strftime("%Y-%m-%d"):
                current_streak += 1
                expected -= timedelta(days=1)
            else:
                break

    longest_streak = 0
    if sorted_dates:
        ascending = list(reversed(sorted_dates))
        streak = 1
        for i in range(1, len(ascending)):
            prev_d = datetime.strptime(ascending[i - 1], "%Y-%m-%d").date()
            curr_d = datetime.strptime(ascending[i], "%Y-%m-%d").date()
            if (curr_d - prev_d).days == 1:
                streak += 1
            else:
                longest_streak = max(longest_streak, streak)
                streak = 1
        longest_streak = max(longest_streak, streak)

    week_set = set()
    parsed_dts = []
    for a in activities:
        s = a.get("start_date_local")
        if not s:
            continue
        dt = datetime.strptime(s[:19].replace("T", " "), "%Y-%m-%d %H:%M:%S")
        parsed_dts.append(dt)
        week_set.add(get_week_key(dt))

    current_week_streak = 0
    d_ptr = now
    if get_week_key(d_ptr) not in week_set:
        d_ptr = now - timedelta(days=7)
    if get_week_key(d_ptr) in week_set:
        seen = set()
        while True:
            key = get_week_key(d_ptr)
            if key in week_set and key not in seen:
                seen.add(key)
                current_week_streak += 1
                d_ptr -= timedelta(days=7)
            else:
                break

    longest_week_streak = 0
    if parsed_dts:
        earliest = min(parsed_dts)
        latest = max(parsed_dts)
        streak = 0
        cursor = earliest
        while cursor <= latest:
            if get_week_key(cursor) in week_set:
                streak += 1
                longest_week_streak = max(longest_week_streak, streak)
            else:
                streak = 0
            cursor += timedelta(days=7)

    return {
        "currentStreak": current_streak,
        "longestStreak": longest_streak,
        "currentWeekStreak": current_week_streak,
        "longestWeekStreak": longest_week_streak,
    }


def compute_personal_bests(activities: list[dict]) -> list[dict]:
    runs = [
        a
        for a in activities
        if a.get("type") == "Run"
        and a.get("summary_polyline")
        and len(a["summary_polyline"]) > 20
    ]
    bests = []
    for key, min_km, max_km in PB_DISTANCES:
        matching = []
        for a in runs:
            km = (a.get("distance") or 0) / 1000.0
            if km < min_km or km > max_km:
                continue
            secs = parse_moving_time(a.get("moving_time"))
            pace_per_km = secs / km if km > 0 else 0
            if 180 <= pace_per_km <= 480:
                matching.append((secs, a))
        if not matching:
            bests.append({"key": key, "time": 0, "activity": None})
        else:
            best_secs, best_act = min(matching, key=lambda x: x[0])
            bests.append(
                {"key": key, "time": best_secs, "activity": to_meta(best_act)}
            )
    return bests


def write_json(path: Path, data: object) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text, encoding="utf-8")
    return len(text.encode("utf-8"))


def export_frontend_data() -> None:
    generator = Generator(SQL_FILE)
    activities = generator.load()

    data_dir = ROOT_DIR / "public" / "data"
    activities_dir = data_dir / "activities"
    routes_dir = data_dir / "routes"

    for sub in (activities_dir, routes_dir):
        if sub.exists():
            shutil.rmtree(sub)
        sub.mkdir(parents=True, exist_ok=True)

    by_year_meta: dict[int, list[dict]] = defaultdict(list)
    by_year_routes: dict[int, dict[str, str]] = defaultdict(dict)
    yearly_stats: dict[str, dict] = {}
    countries: set[str] = set()
    provinces: dict[str, int] = defaultdict(int)

    total_distance = 0.0
    total_seconds = 0

    for act in activities:
        start_local = act.get("start_date_local") or ""
        if len(start_local) < 4:
            continue
        yr = int(start_local[:4])
        dist = float(act.get("distance") or 0.0)
        secs = parse_moving_time(act.get("moving_time"))

        total_distance += dist
        total_seconds += secs

        meta = to_meta(act)
        by_year_meta[yr].append(meta)

        poly = act.get("summary_polyline") or ""
        if poly:
            by_year_routes[yr][str(act["run_id"])] = poly

        yr_str = str(yr)
        if yr_str not in yearly_stats:
            yearly_stats[yr_str] = {"count": 0, "distance": 0.0, "seconds": 0}
        yearly_stats[yr_str]["count"] += 1
        yearly_stats[yr_str]["distance"] += dist
        yearly_stats[yr_str]["seconds"] += secs

        loc = act.get("location_country")
        country = extract_country(loc)
        if country:
            countries.add(country)
        province = extract_province(loc)
        if province:
            provinces[province] += 1

    years = sorted(by_year_meta.keys(), reverse=True)
    latest_year = years[0] if years else datetime.now().year
    years_active = (years[0] - years[-1] + 1) if years else 0

    latest_activity = None
    if activities:
        latest_raw = max(activities, key=lambda a: a.get("start_date_local") or "")
        latest_activity = to_meta(latest_raw)

    summary = {
        "years": years,
        "latestYear": latest_year,
        "totalDistance": total_distance,
        "totalCount": len(activities),
        "totalSeconds": total_seconds,
        "yearsActive": years_active,
        "countries": sorted(countries),
        "provinces": dict(provinces),
        "latestActivity": latest_activity,
        "personalBests": compute_personal_bests(activities),
        "streaks": compute_streaks(activities),
        "yearlyStats": yearly_stats,
    }

    summary_bytes = write_json(data_dir / "summary.json", summary)
    meta_bytes_total = 0
    route_bytes_total = 0

    for yr in years:
        meta_bytes_total += write_json(
            activities_dir / f"{yr}.json", by_year_meta[yr]
        )
        route_bytes_total += write_json(
            routes_dir / f"{yr}.json", by_year_routes.get(yr, {})
        )

    print(
        f"Exported {len(activities)} activities across {len(years)} years -> {data_dir}"
    )
    print(f"  summary.json: {summary_bytes / 1024:.1f} KB")
    print(f"  activities/*.json total: {meta_bytes_total / 1024:.1f} KB")
    print(f"  routes/*.json total: {route_bytes_total / 1024:.1f} KB")


if __name__ == "__main__":
    export_frontend_data()
