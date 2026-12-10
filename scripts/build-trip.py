#!/usr/bin/env python3
"""Build trip.json and catalog.json. Coordinates are copied from the Michelin CSV or from reviewed Nominatim/Overpass hits. Nothing is interpolated."""

import csv
import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = Path(__file__).resolve().parent / "sources" / "michelin-restaurants-2027.csv"

# Reviewed hits only. lat, lng, source note.
REVIEWED = {
    "cnx": (18.7689889, 98.9681227, "Nominatim：ท่าอากาศยานนานาชาติเชียงใหม่"),
    "tpe": (25.0793174, 121.2345977, "Nominatim：臺灣桃園國際機場"),
    "wat-chedi-luang": (18.7871427, 98.986784, "Nominatim：วัดเจดีย์หลวงวรวิหาร"),
    "wat-phra-singh": (18.7882068, 98.9813773, "Nominatim：วัดพระสิงห์"),
    "doi-suthep": (18.8050094, 98.9221843, "Nominatim：วัดพระธาตุดอยสุเทพราชวรวิหาร"),
    "wat-chiang-man": (18.7935584, 98.9893792, "Nominatim：วัดเชียงมั่น"),
    "wat-pha-lat": (18.799226, 98.934002, "Nominatim：วัดผาลาด"),
    "wat-umong": (18.7831026, 98.9525787, "Nominatim：วัดอุโมงค์(สวนพุทธรรม)"),
    "khao-soi-khun-yai": (18.7953327, 98.9832948, "Nominatim：Khao Soi Khun Yai"),
    "neng": (18.7997743, 99.0047775, "Nominatim：Neng Roast Pork Leg"),
    "jing-jai": (18.8080998, 98.9949021, "Nominatim：Jing Jai Market"),
    "baan-kang-wat": (18.7767499, 98.9482643, "Nominatim：Baan Kang Wat"),
    "wua-lai-market": (18.7809054, 98.9878863, "Nominatim：ถนนคนเดินวัวลาย"),
    "night-bazaar": (18.7855278, 99.0005876, "Nominatim：ถนนช้างคลาน"),
    "anusarn": (18.7828969, 99.0005561, "Nominatim：Anusarn Market"),
    "akha-original": (18.7940271, 98.9925601, "Nominatim：Akha Ama (The New Original)"),
    "roast8ry": (18.798829, 98.9686322, "Nominatim：Roast8ry Lab"),
    "ristr8to": (18.79910, 98.96722, "Overpass：name=Ristr8to，amenity=cafe"),
    "graph": (18.7915849, 98.9915628, "Nominatim：Graph"),
    "zoe": (18.7908639, 98.9905989, "Nominatim：Zoe in Yellow Pub"),
    "north-gate-jazz": (18.7951915, 98.9870026, "Nominatim：North Gate Jazz Co-op"),
    "enp": (19.214683, 98.8616387, "Nominatim：Elephant Nature Park"),
    "ejs": (18.6738311, 98.8696531, "Nominatim：Elephant Jungle Sanctuary"),
    "jungle-flight": (18.9529042, 99.2962861, "Nominatim：Jungle Flight (zip line)"),
    "fah-spa": (18.7929728, 98.9860419, "Nominatim：Fah Lanna Spa"),
    "fah-loi": (18.7839781, 99.002634, "Photon／OSM：Fah Lanna，ถนนลอยเคราะห์"),
    "white-temple": (19.8238794, 99.7628959, "Nominatim：วัดร่องขุ่น"),
    "baan-dam": (19.9911504, 99.8611152, "Nominatim：บ้านดำ"),
    "blue-temple": (19.923357, 99.8417552, "Nominatim：วัดร่องเสือเต้น"),
    "chang-phuak": (18.7954331, 98.9865942, "Nominatim：ประตูช้างเผือก。夜市在門前，這是城門不是攤位中心"),
    "inthanon": (18.5521285, 98.4798377, "Nominatim：พระมหาธาตุนภเมทนีดล"),
    "nophaburi": (18.7832579, 98.9818219, "Nominatim：Nophaburi Bar"),
    "tha-phae": (18.7877625, 98.9932697, "Nominatim：ประตูท่าแพ"),
    "story106": (18.7876342, 98.9982798, "Nominatim：The Story"),
    "heartwork": (18.7776871, 98.995543, "Nominatim：Heartwork the Sharing Space"),
    "punspace": (18.78663, 98.99134, "Overpass：Punspace Tha Phae Gate，ถนนราชดำเนิน ซอย 4"),
    "white-rabbit": (18.7943597, 98.9870801, "Photon／OSM：White Rabbit，ถนนพระปกเกล้า"),
    "pai": (19.3581061, 98.4405794, "Nominatim：ปาย"),
    "maya": (18.80243, 98.96730, "Nominatim：เมญ่า（MAYA）"),
}

LEVEL = {
    "星": "star",
    "必比登": "bib",
    "Selected": "selected",
    "2026 Selected": "selected-2026",
    "購物": "shop",
    "Hotel": "hotel",
}


def slug(text):
    text = unicodedata.normalize("NFKD", text)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    keep = []
    for ch in text.lower():
        if ch.isascii() and ch.isalnum():
            keep.append(ch)
        elif keep and keep[-1] != "-":
            keep.append("-")
    return "".join(keep).strip("-")[:48]


def load_csv():
    with CSV_PATH.open(newline="", encoding="utf-8-sig") as handle:
        return list(csv.DictReader(handle))


def num(value):
    value = (value or "").strip()
    if not value:
        return None
    return float(value)


def act(id_, date, start, duration, category, name, place=None, notes="", locked=False, optional=False, cost=None, transport=None, tz="Asia/Bangkok"):
    return {
        "id": id_,
        "dayId": "day-" + date.replace("-", ""),
        "date": date,
        "start": start,
        "durationMin": duration,
        "timezone": tz,
        "category": category,
        "name": name,
        "placeId": place,
        "locked": locked,
        "optional": optional,
        "timeTentative": False,
        "cost": cost,
        "transport": transport,
        "film": None,
        "notes": notes,
    }


def hop(mode, frm, to):
    return {"mode": mode, "fromPlaceId": frm, "toPlaceId": to, "icons": [mode]}


def priced(amount, currency, status, note, scope="person"):
    return {"amount": amount, "currency": currency, "scope": scope, "status": status, "note": note}


def unpriced(note, currency="THB"):
    return {"amount": None, "currency": currency, "scope": "person", "status": "unconfirmed", "note": note}


def main():
    rows = load_csv()
    michelin = []
    shopping = []
    unresolved = []
    by_name = {}
    for index, row in enumerate(rows, start=1):
        level = LEVEL.get(row["Level"])
        if level == "hotel":
            continue
        lat, lng = num(row["Latitude"]), num(row["Longitude"])
        item = {
            "id": f"cat-{slug(row['Name'])}",
            "name": row["Name"],
            "level": level,
            "area": row["Area"],
            "address": row["Address"],
            "hours": row["Hours"],
            "note": " ".join(part for part in [row["Note"], row["Itinerary"], f"座標來源：{row['CoordSource']}" if row["CoordSource"] else ""] if part),
            "lat": lat,
            "lng": lng,
        }
        by_name[row["Name"]] = item
        if level == "shop":
            shopping.append(item)
        else:
            michelin.append(item)
        if lat is None:
            unresolved.append({
                "name": row["Name"],
                "address": row["Address"],
                "reason": row["CoordSource"] or "清單標成找不到可靠座標，Nominatim 也沒有可核對的命中",
            })

    shopping.append({
        "id": "cat-maya",
        "name": "MAYA Lifestyle Shopping Center",
        "level": "shop",
        "area": "尼曼",
        "address": "Huay Kaew Rd（เมญ่า）",
        "hours": "未核到",
        "note": "PANPURI 官方門市清單有列 MAYA。座標是 Nominatim 的เมญ่า。",
        "lat": REVIEWED["maya"][0],
        "lng": REVIEWED["maya"][1],
    })

    def reviewed_place(key, name, address, hours, note, kind="attraction", group=""):
        hit = REVIEWED.get(key)
        item = {
            "id": f"place-{key}",
            "name": name,
            "address": address,
            "hours": hours,
            "note": note if not hit else f"{note} {hit[2]}".strip(),
            "lat": None if not hit else hit[0],
            "lng": None if not hit else hit[1],
            "kind": kind,
            "group": group,
        }
        return item

    # Itinerary pins. Michelin restaurants keep the CSV coordinate.
    def from_csv(name, kind="food"):
        src = by_name[name]
        return {
            "id": "place-" + slug(name),
            "name": src["name"],
            "address": f"{src['area']}｜{src['address']}",
            "hours": src["hours"],
            "note": src["note"],
            "lat": src["lat"],
            "lng": src["lng"],
            "kind": kind,
            "group": "",
        }

    hotel = {
        "id": "place-hotel",
        "name": "杜昂塔灣酒店 Duangtawan Hotel",
        "address": "132 Loy Kroh Rd, Chang Khlan, Chiang Mai 50100",
        "hours": "官網：14:00 後入住、12:00 退房；可寄放行李",
        "note": "已訂。夜市區。清單座標標為約略。官網寫機場專車每人每趟 150 泰銖，出發前向櫃台確認。",
        "lat": 18.78374,
        "lng": 98.99915,
        "kind": "lodging",
        "group": "",
    }

    places = [
        hotel,
        reviewed_place("tpe", "台北桃園機場 TPE", "台灣桃園國際機場", "", "去程出發、回程抵達。", "hub"),
        reviewed_place("cnx", "清邁國際機場 CNX", "Chiang Mai International Airport", "", "國際線。", "hub"),
        reviewed_place("wat-umong", "悟孟寺 Wat Umong", "135 Suthep, Chiang Mai", "每日 04:00–20:00", "林間隧道古寺。進殿脫鞋、遮肩遮膝。", "attraction", "寺廟"),
        reviewed_place("baan-kang-wat", "班康瓦藝術村 Baan Kang Wat", "191–197 Soi Wat Umong", "週二至週日 10:00–18:00；週一休", "12/24 週四有開。村內 Graph Cafe 分店週一休。", "attraction", "市集"),
        from_csv("Khao Soi Mae Sai"),
        reviewed_place("wat-pha-lat", "帕拉寺 Wat Pha Lat", "Ban Huay Pha Lat 101, Sriwichai Alley", "每日 06:00–17:30", "素貼山森林溪畔。雨天可改回市區。", "attraction", "寺廟"),
        reviewed_place("one-nimman-anchor", "One Nimman", "1 Nimmanhaemin Rd, Suthep", "分享文寫 11:00–22:00（未核到）；PANPURI 週一至五 11:00–21:00、週六日 11:00–22:00（官方）", "文創與 PANPURI。座標沿用購物清單。", "attraction", "購物"),
        reviewed_place("white-temple", "白廟 Wat Rong Khun", "Chiang Rai", "週一至週五 08:00–17:00", "行程頁引述 2026 年起外國人門票 200 泰銖。服裝過肩過膝。", "attraction", "寺廟"),
        reviewed_place("baan-dam", "黑屋博物館 Baan Dam Museum", "Chiang Rai", "09:00–17:00（常見午休暫停售票）", "行程頁引述門票 80 泰銖。", "attraction"),
        reviewed_place("blue-temple", "藍廟 Wat Rong Suea Ten", "Chiang Rai", "每日 07:00–20:00", "行程頁寫免費入場。", "attraction", "寺廟"),
        reviewed_place("chang-phuak", "北門夜市 Chang Phuak", "ช้างเผือก門前", "每日 17:00–00:00", "座標是城門，夜市在門前。", "attraction", "夜市"),
        reviewed_place("north-gate-jazz", "North Gate Jazz Co-Op", "95/1-2 Sri Phum Road", "店家 IG 寫每日 19:30–01:00；主場常見約 20:30", "分享文的 91/1-2 已改以 95/1-2 為準。", "attraction", "酒吧"),
        reviewed_place("jing-jai", "真心市集 Jing Jai Market", "46 Atsadathon Rd", "週末農夫市集 06:30–15:00", "12/26 週六。", "attraction", "市集"),
        reviewed_place("enp", "Elephant Nature Park", "Mae Taeng", "午後場接送約 12:00–12:30", "不騎、不表演、不強迫共浴。官網午後場 2,500 泰銖／人。", "attraction", "大象"),
        from_csv("Euang Kam Sai"),
        reviewed_place("wua-lai-market", "週六南門夜市 Wua Lai", "69 Wua Lai Rd", "週六 17:00–22:00", "府／市政資料寫到 22:00。銀器街在同一條路。", "attraction", "夜市"),
        reviewed_place("inthanon", "茵他儂國王皇后雙塔", "Doi Inthanon", "Ang Ka 棧道每日 06:00–18:00", "Ang Ka 木棧道沒有查到單獨座標，不另標。山頂清晨很冷。", "attraction"),
        reviewed_place("tha-phae", "塔佩門／週日步行街", "Ratchadamnoen Rd，ประตูท่าแพ", "週日 17:00–22:30", "座標是塔佩門，步行街從這裡往西。", "attraction", "夜市"),
        reviewed_place("wat-chedi-luang", "契迪龍寺 Wat Chedi Luang", "103 Prapokklao Rd", "常見開到約 22:00，殿內可能較早關", "12/27 沿週日步行街看夜燈大塔。清邁府官網曾寫 08:00–17:00。", "attraction", "寺廟"),
        reviewed_place("wat-phra-singh", "帕辛寺 Wat Phra Singh", "2 Samlarn Rd", "週日殿內時間各來源不一致", "先看外觀，以現場為準。", "attraction", "寺廟"),
        from_csv("Roti Pa Day（Rotee Pa Day）"),
        from_csv("Kiti Panit"),
        reviewed_place("white-rabbit", "The White Rabbit", "古城老宅，พระปกเกล้า一帶", "每日 18:00–00:00", "隱密系調酒。", "attraction", "酒吧"),
        from_csv("Ekachan The Ethnic Thai Cuisine"),
        from_csv("Belén by Paulo Airaudo"),
        reviewed_place("nophaburi", "Nophaburi Bar", "古城 Samlaan 路", "週二 18:00–00:00；週三休", "吧台。", "attraction", "酒吧"),
        reviewed_place("punspace", "Punspace Tha Phae Gate", "塔佩門內 Ratchadamnoen 路 4 巷", "官網：週一至週六 09:00–18:00", "日票約 289 泰銖起出自 Time Out，官網價目本次未讀出。", "attraction"),
        reviewed_place("story106", "The Story 106", "塔佩路 200–202", "地圖列表約 08:00–21:00，官網未列", "12/30 下午較近的備選。日票未核到。", "attraction"),
        reviewed_place("heartwork", "Heartwork the Sharing Space", "Kampangdin 路 196", "Time Out：週一至週六 09:00–17:30；週日休", "日票從 90 泰銖起（Time Out）。17:00 後緩衝短。", "attraction"),
        reviewed_place("anusarn", "阿努薩夜市 Anusarn Market", "Chang Khlan", "每日約 17:00–23:00", "距飯店步行約 3 分鐘。", "attraction", "夜市"),
        reviewed_place("night-bazaar", "清邁夜市 Night Bazaar", "Changklan Rd", "常見約 17:00–23:00", "踩出飯店即到。分享文寫到 24:00，未獲一致確認。", "attraction", "夜市"),
        from_csv("Guay Jub Chang Moi Tat Mai"),
        from_csv("Big C Market Pantip", "attraction"),
        reviewed_place("fah-loi", "Fah Lanna Massage Loy Kroh", "163 Loi Kroh Rd", "官網每日 12:00–21:00", "飯店附近，步行約 3–5 分鐘。", "attraction"),
    ]

    # One Nimman appears twice if CSV shop and anchor differ. Keep anchor coords from CSV shop.
    one = by_name["One Nimman（PANPURI）"]
    for place in places:
        if place["id"] == "place-one-nimman-anchor":
            place["lat"] = one["lat"]
            place["lng"] = one["lng"]
            place["id"] = "place-one-nimman"

    # Places we looked up and refused to pin.
    missing_named = [
        ("Let’s Relax Spa Nimman Soi 3", "尼曼 3 巷", "Nominatim／Photon 沒有對上尼曼 3 巷這間。Photon 命中的是 Loy Kroh 另一點，不採用。"),
        ("Tong Tem Toh", "尼曼", "Nominatim 無結果。Photon 只有一條沒有店名的尼曼 13 巷座標，不採用。"),
        ("The Continental Bar", "尼曼巷內", "沒有店名相符的命中。"),
        ("Calm Massage & Spa（Suriwong）", "Suriwong", "Overpass 有其他 Calm 點，都不在 Suriwong、也不在飯店南邊 500–700 公尺，不採用。"),
        ("MaHoRee City of Music", "Prapokklao", "查到的是城市名稱，不是這間店。"),
        ("Tha Phae East", "塔佩路巷內", "英文查詢命中外府地點，不採用。"),
        ("Khao Soi Mae Manee", "24 Chotana Rd", "命中的是泛稱 Kao Soi，不是 Mae Manee。"),
        ("Cheevit Cheeva", "6 Siri Mangkalajarn Rd Lane 7", "命中點在東邊 99.02，與西邊地址不符，不採用。"),
        ("CHARLIE THAI TEA", "尼曼 9 巷與 13 巷", "沒有店名相符的命中。"),
        ("Warm Up Cafe", "40 Nimman Rd", "Nominatim 無結果。"),
        ("Akha Ama La Fattoria", "175 Rachadamnoen Rd", "Overpass 有 Akha Ama Phrasingh 這筆，但這次查詢沒有帶回座標，不猜。"),
        ("CMU Night Market", "Soi Suthep", "Nominatim 無結果。"),
        ("San Kamphaeng Hot Springs", "Mae On", "Nominatim 無結果。"),
        ("Chiang Mai Elephant Sanctuary", "136/8 Ratchapakhinai Rd", "命中的 Elephant Sanctuary 在市北，不是這條古城地址，不採用。"),
        ("Grandma's Home Cooking School", "172/7 Saraphi", "命中點在羅勇府，不採用。"),
        ("Phoenix Adventure Park", "147 Moo 6 Mae Raem", "命中的是另一個 adventure park 名稱，不採用。"),
        ("Ang Ka 雲霧森林木棧道", "Doi Inthanon 山頂", "沒有名為 Ang Ka trail 的命中。行程改標在雙塔，不另釘。"),
        ("Elephant Nature Park 市區辦公室", "1 Ratchamanka Rd", "只查到 Mae Taeng 園區，市區辦公室沒有命中。"),
    ]
    for name, address, reason in missing_named:
        unresolved.append({"name": name, "address": address, "reason": reason})

    alternatives = [
        reviewed_place("doi-suthep", "素貼山雙龍寺 Wat Phra That Doi Suthep", "9 Moo 9", "完整時段本次未核到", "12/24 若想改看市景，可取代帕拉寺。", "attraction", "寺廟"),
        reviewed_place("wat-chiang-man", "瓦清曼寺 Wat Chiang Man", "171 Ratchapakhinai Rd", "旅遊局資料曾寫 06:00–17:00", "清邁最古寺。12/27 晚上殿區可能已關。", "attraction", "寺廟"),
        reviewed_place("khao-soi-khun-yai", "Khao Soi Khun Yai", "Sri Poom 8 Alley", "分享文 10:00–14:00，賣完收（未核到）", "不順 12/24 西邊路線。", "food", "小吃"),
        reviewed_place("neng", "Neng Roasted Pork", "2 Rattanakosin Rd", "分享文 10:30–22:00（未核到）", "甕仔烤豬。", "food", "小吃"),
        reviewed_place("akha-original", "Akha Ama（The New Original）", "Moonmueang Soi 9", "分享文 08:00–17:00（未核到）", "17:00 打烊，上班日趕不上。", "food", "咖啡"),
        reviewed_place("roast8ry", "Roast8ry Lab", "14 Nimman Lane 3", "分享文 08:00–17:00（未核到）", "與 12/24 按摩時段對不上。", "food", "咖啡"),
        reviewed_place("ristr8to", "Ristr8to Original", "15/3 Nimman Rd", "分享文 07:00–17:30（未核到）", "在尼曼。", "food", "咖啡"),
        reviewed_place("graph", "Graph Cafe 古城本店", "25/1 Ratvithi Rd", "本店時間未核到", "12/24 已改去班康瓦分店。", "food", "咖啡"),
        reviewed_place("zoe", "Zoe in Yellow", "48/1 Ratvithi Rd", "分享文 17:00–24:00（未核到）", "風格較嗨，不替換 12/28 的調酒吧。", "attraction", "酒吧"),
        reviewed_place("ejs", "Elephant Jungle Sanctuary", "356 M.9 San Pa Tong", "分享文 09:00–17:00（未核到）", "不建議替換 ENP。先問洗澡與團次。", "attraction", "大象"),
        reviewed_place("jungle-flight", "Jungle Flight", "Doi Saket", "分享文 09:00–14:30（未核到）", "滑索，要占半天，不插入。", "attraction", "戶外"),
        reviewed_place("fah-spa", "Fah Lanna Spa 古成分店", "57, 57/1 Wiang Kaew Rd", "分享文 12:00–21:00（未核到）", "12/28 選配改用更近的 Loy Kroh 分店。", "attraction", "按摩"),
        reviewed_place("fah-loi", "Fah Lanna Massage Loy Kroh", "163 Loi Kroh Rd", "官網每日 12:00–21:00", "飯店附近。60 分鐘最晚約 20:00。", "attraction", "按摩"),
        reviewed_place("pai", "拜縣 Pai", "Mae Hong Son", "", "山路多彎，建議兩天一夜，這趟不排。", "attraction", "一日遊"),
        reviewed_place("story106", "The Story 106", "Tha Phae Rd 200–202", "地圖列表約 08:00–21:00，官網未列", "12/30 下午備選。", "attraction", "工作"),
        reviewed_place("heartwork", "Heartwork the Sharing Space", "Kampangdin Rd 196", "週一至週六 09:00–17:30；週日休（Time Out）", "12/30 下午備選。", "attraction", "工作"),
    ]
    # Drop alternatives that are the scheduled pin itself (fah-loi is scheduled as optional).
    # Keep them: the layer is the wishlist. fah-loi is also on 12/28 as optional activity.
    # story/heartwork are backup pins and also alternatives.

    # Remove duplicate ids that are also primary itinerary places from the alt layer by filtering in the map? 
    # User wants 備選 for places not on the main route. Remove story? They are backups, show on alt layer.
    # fah-loi is on the optional itinerary. Still useful on alt. OK.

    catalog = {
        "hotel": {k: hotel[k] for k in ("id", "name", "address", "hours", "note", "lat", "lng")},
        "michelin": [{k: item[k] for k in ("id", "name", "level", "area", "address", "hours", "note", "lat", "lng")} for item in michelin],
        "shopping": [{k: item[k] for k in ("id", "name", "area", "address", "hours", "note", "lat", "lng")} for item in shopping],
        "alternatives": [{k: item[k] for k in ("id", "name", "address", "hours", "note", "lat", "lng", "group")} for item in alternatives],
        "unresolved": unresolved,
    }

    place_ids = {item["id"] for item in places}
    # activities may reference place-one-nimman
    assert "place-one-nimman" in place_ids

    def go(mode, frm, to):
        return hop(mode, frm, to)

    A = act
    activities = [
        A("act-flight-out", "2026-12-23", "18:55", 40, "transport", "AirAsia 起飛", "place-tpe",
          "已訂。TPE 18:55 → CNX 22:00。票價、票號、座位不記入。這 40 分鐘是起飛時段，不是飛行時間。",
          True, cost=unpriced("已訂，票價不記入"), transport=go("flight", "place-tpe", "place-cnx"), tz="Asia/Taipei"),
        A("act-arrive", "2026-12-23", "22:00", 30, "transport", "抵達清邁機場", "place-cnx",
          "入境、取行李。"),
        A("act-transfer-in", "2026-12-23", "22:30", 25, "transport", "前往飯店", None,
          "約 5–6 公里、約 15 分鐘。可叫 Grab，或問飯店機場專車（官網寫每人每趟 150 泰銖）。Grab 車資未查到，不估算。",
          transport=go("grab", "place-cnx", "place-hotel")),
        A("act-checkin", "2026-12-23", "23:00", 30, "lodging", "入住杜昂塔灣酒店", "place-hotel",
          "已訂。金額與房號不記入。", cost=unpriced("已訂，房價與房號不記入")),
        A("act-snack-23", "2026-12-23", "23:40", 40, "food", "選配：夜市或阿努薩消夜", "place-night-bazaar",
          "出關若已晚、攤位要收了，就在飯店解決。", optional=True, cost=unpriced("餐費未查到，不估算")),

        A("act-breakfast-24", "2026-12-24", "09:30", 35, "food", "在飯店補眠、吃早餐", "place-hotel",
          "昨夜 22:00 落地，這天不趕早。", cost=unpriced("早餐是否含在房價裡，未記入")),
        A("act-go-umong", "2026-12-24", "10:05", 25, "transport", "前往悟孟寺", None,
          "約 6–7 公里、20–25 分鐘，行程頁估算。", transport=go("grab", "place-hotel", "place-wat-umong")),
        A("act-umong", "2026-12-24", "10:30", 50, "attraction", "悟孟寺 Wat Umong", "place-wat-umong",
          "穿長褲或長裙、遮肩、進殿脫鞋。不要用腳指佛像，也不要摸小孩的頭。"),
        A("act-go-baan", "2026-12-24", "11:20", 10, "transport", "前往班康瓦", None,
          "距悟孟寺約 1.5 公里。", transport=go("grab", "place-wat-umong", "place-baan-kang-wat")),
        A("act-baan", "2026-12-24", "11:30", 60, "attraction", "班康瓦藝術村", "place-baan-kang-wat",
          "週四有開。可在村裡的 Graph Cafe 分店喝一杯。"),
        A("act-go-khaosoi", "2026-12-24", "12:30", 15, "transport", "前往 Khao Soi Mae Sai", None,
          "約 5 公里、15 分鐘，行程頁估算。", transport=go("grab", "place-baan-kang-wat", "place-khao-soi-mae-sai")),
        A("act-khaosoi", "2026-12-24", "12:45", 75, "food", "午餐：Khao Soi Mae Sai", "place-khao-soi-mae-sai",
          "米其林必比登。週一至六 08:00–16:00，週四有開。單人翻桌快。", cost=unpriced("餐費未查到，不估算")),
        A("act-go-phalat", "2026-12-24", "14:00", 20, "transport", "前往帕拉寺", None,
          "往西約 7–8 公里、20–25 分鐘，行程頁估算。", transport=go("grab", "place-khao-soi-mae-sai", "place-wat-pha-lat")),
        A("act-phalat", "2026-12-24", "14:20", 110, "attraction", "帕拉寺 Wat Pha Lat", "place-wat-pha-lat",
          "本日不加雙龍寺，以免擠掉下山按摩。雨天或累了可改回市區。"),
        A("act-go-nimman", "2026-12-24", "16:10", 20, "transport", "前往尼曼", None,
          "Let’s Relax Nimman Soi 3 沒有查到可靠座標，這段先畫到 One Nimman。下山約 6 公里。",
          transport=go("grab", "place-wat-pha-lat", "place-one-nimman")),
        A("act-massage-24", "2026-12-24", "16:30", 90, "other", "Let’s Relax Spa（尼曼 3 巷，90 分鐘）", None,
          "每日 10:00–00:00。須至少提前 24 小時預約。店的座標未查到，地圖不標。", cost=unpriced("按摩價格未查到，不估算")),
        A("act-dinner-24", "2026-12-24", "19:00", 80, "food", "晚餐：Tong Tem Toh", None,
          "每日 08:00–23:00，建議 18:00 前或 20:00 後到。座標未查到，地圖不標。", cost=unpriced("餐費未查到，不估算")),
        A("act-one-nimman", "2026-12-24", "20:20", 40, "attraction", "One Nimman 順路看 PANPURI", "place-one-nimman",
          "週四 PANPURI 21:00 打烊。白色市集週四至週日傍晚開攤，以現場為準。"),
        A("act-back-24", "2026-12-24", "21:05", 25, "transport", "回飯店", None,
          "約 5 公里。聖誕週尼曼路晚上易塞。", transport=go("grab", "place-one-nimman", "place-hotel")),
        A("act-bar-24", "2026-12-24", "21:00", 50, "attraction", "選配：The Continental Bar", None,
          "每日 18:30–00:00。座標未查到。想早回就省略。", optional=True),

        A("act-go-white", "2026-12-25", "07:00", 210, "transport", "清萊拼團出發", None,
          "首選 KKday 含白廟、黑屋、藍廟的方案，約 12–13 小時，07:00–07:30 接。最少 2 人成團。單程約 190 公里、3–3.5 小時，時間是行程頁估算。",
          transport=go("drive", "place-hotel", "place-white-temple"),
          cost=priced(1007, "TWD", "quoted", "2026-11-25 KKday 繁中列表頁每人起價。方案與日期會變，尚未下訂。")),
        A("act-white", "2026-12-25", "10:30", 140, "attraction", "白廟 Wat Rong Khun", "place-white-temple",
          "上午光線較好。聖誕人潮多。", cost=priced(200, "THB", "quoted", "行程頁引述 2026 年起外國人門票 200 泰銖（含藝術洞穴）。本次未再向售票處核對。")),
        A("act-go-black", "2026-12-25", "12:50", 40, "transport", "前往黑屋", None,
          "距白廟約 25 公里、35 分鐘，行程頁估算。", transport=go("drive", "place-white-temple", "place-baan-dam")),
        A("act-black", "2026-12-25", "13:30", 90, "attraction", "黑屋博物館", "place-baan-dam",
          "排午後，避開常見的午休停售。", cost=priced(80, "THB", "quoted", "行程頁引述門票 80 泰銖。本次未再核對。")),
        A("act-go-blue", "2026-12-25", "15:00", 20, "transport", "前往藍廟", None,
          "約 10 公里、20 分鐘，行程頁估算。", transport=go("drive", "place-baan-dam", "place-blue-temple")),
        A("act-blue", "2026-12-25", "15:20", 80, "attraction", "藍廟 Wat Rong Suea Ten", "place-blue-temple",
          "傍晚光線較飽。", cost=priced(0, "THB", "official", "行程頁寫免費入場。")),
        A("act-back-25", "2026-12-25", "16:40", 200, "transport", "拼團返回清邁北門", None,
          "回程若塞車，晚餐改吃夜市。車程是行程頁估算，不是即時路況。", transport=go("drive", "place-blue-temple", "place-chang-phuak")),
        A("act-north-market", "2026-12-25", "20:00", 70, "food", "晚餐：北門夜市", "place-chang-phuak",
          "不訂正餐，回程延誤也吃得成。", cost=unpriced("餐費未查到，不估算")),
        A("act-go-jazz", "2026-12-25", "21:10", 10, "transport", "步行到爵士酒吧", None,
          "夜市旁約 2 分鐘。", transport=go("walk", "place-chang-phuak", "place-north-gate-jazz")),
        A("act-jazz", "2026-12-25", "21:20", 70, "attraction", "North Gate Jazz Co-Op", "place-north-gate-jazz",
          "站在門邊聽就好。"),
        A("act-back-jazz", "2026-12-25", "22:30", 20, "transport", "回飯店", None,
          "約 12–15 分鐘。", transport=go("grab", "place-north-gate-jazz", "place-hotel")),

        A("act-go-jingjai", "2026-12-26", "07:30", 15, "transport", "前往真心市集", None,
          "約 4–4.5 公里、12–15 分鐘。", transport=go("grab", "place-hotel", "place-jing-jai")),
        A("act-jingjai", "2026-12-26", "07:45", 150, "attraction", "真心市集早市與早餐", "place-jing-jai",
          "08:00 前人少一些。可看咖啡豆與手工小物。", cost=unpriced("早餐預算未查到，不估算")),
        A("act-back-jingjai", "2026-12-26", "10:15", 15, "transport", "回飯店", None, "", transport=go("grab", "place-jing-jai", "place-hotel")),
        A("act-rest-26", "2026-12-26", "10:30", 80, "lodging", "回飯店小休", "place-hotel",
          "為下午出城留體力。選配粿汁見下一筆。也可改 Warorot 買乾貨，室內約到 18:00。"),
        A("act-guayjub", "2026-12-26", "10:40", 40, "food", "選配：Guay Jub 粿汁", "place-guay-jub-chang-moi-tat-mai",
          "每日 10:00–15:00。早市吃過就只點一小碗。同一時段的另一選是 Lung Khajohn（週六有開），兩家擇一，不疊在時間軸上。",
          optional=True, cost=unpriced("餐費未查到，不估算")),
        A("act-go-enp", "2026-12-26", "12:00", 80, "transport", "前往 Elephant Nature Park", None,
          "官網午後場 12:00–12:30 飯店接送。車程是估算。KKday 同名頁只見早場，會跟市集衝突。",
          transport=go("drive", "place-hotel", "place-enp")),
        A("act-enp", "2026-12-26", "13:20", 180, "attraction", "大象自然公園午後觀察", "place-enp",
          "不騎乘、不表演、不強迫共浴。返程時間以預約確認。",
          cost=priced(2500, "THB", "official", "官網午後場標價 2,500 泰銖／人。尚未完成預約。")),
        A("act-back-enp", "2026-12-26", "16:20", 80, "transport", "返回飯店", None,
          "返程是估算。若趕不上 18:15 的晚餐，直接去夜市吃小吃。", transport=go("drive", "place-enp", "place-hotel")),
        A("act-go-euang", "2026-12-26", "17:50", 25, "transport", "前往 Euang Kam Sai", None,
          "在 Wua Lai Rd 上，距飯店約 2.4 公里。", transport=go("grab", "place-hotel", "place-euang-kam-sai")),
        A("act-euang", "2026-12-26", "18:15", 40, "food", "晚餐：Euang Kam Sai", "place-euang-kam-sai",
          "必比登，每日 11:00–21:00。先吃正餐，夜市只吃小點。", cost=unpriced("餐費未查到，不估算")),
        A("act-go-wualai", "2026-12-26", "18:55", 10, "transport", "走到週六夜市", None,
          "同一條 Wua Lai Rd。", transport=go("walk", "place-euang-kam-sai", "place-wua-lai-market")),
        A("act-wualai", "2026-12-26", "19:05", 100, "attraction", "週六南門夜市", "place-wua-lai-market",
          "銀器、小吃。娃娃鼻通棒可能要排隊。以 22:00 收市為準。"),
        A("act-back-wualai", "2026-12-26", "20:45", 15, "transport", "回飯店", None,
          "", transport=go("grab", "place-wua-lai-market", "place-hotel")),
        A("act-calm", "2026-12-26", "21:05", 70, "other", "Calm Massage & Spa（Suriwong）", None,
          "每日 12:00–22:00。行程頁寫距飯店約 500–700 公尺。座標未查到，地圖不標。建議先預約。",
          cost=unpriced("按摩價格未查到，不估算")),

        A("act-go-inthanon", "2026-12-27", "07:30", 150, "transport", "茵他儂一日團出發", None,
          "單程約 100 公里、約 2 小時。建議 KKday 輕鬆一日遊，舊城、尼曼、夜市區可接，約 17:00 回到塔佩門。時間是行程頁估算。",
          transport=go("drive", "place-hotel", "place-inthanon"),
          cost=priced(1287, "TWD", "quoted", "2026-11-25 KKday 列表頁每人起價。尚未下訂，價格會變。")),
        A("act-inthanon", "2026-12-27", "10:00", 300, "attraction", "雙塔、Ang Ka 與瀑布", "place-inthanon",
          "Ang Ka 約 360 公尺平緩環線。山頂清晨 8–12°C，極端可到 0–4°C，帶防風外套。沒有 Ang Ka 的單獨座標。"),
        A("act-back-inthanon", "2026-12-27", "15:00", 120, "transport", "返回塔佩門", None,
          "請司機放到塔佩門，好接週日夜市。回程約 2 小時是估算。", transport=go("drive", "place-inthanon", "place-tha-phae")),
        A("act-sunday", "2026-12-27", "17:15", 50, "attraction", "週日步行街（塔佩門這一頭）", "place-tha-phae",
          "Ratchadamnoen Rd，週日 17:00–22:30。手作、木雕、雕刻皂、娃娃鼻通棒，記得問價。"),
        A("act-go-chedi", "2026-12-27", "18:05", 15, "transport", "沿步行街到契迪龍寺", None,
          "", transport=go("walk", "place-tha-phae", "place-wat-chedi-luang")),
        A("act-chedi", "2026-12-27", "18:20", 30, "attraction", "契迪龍寺夜燈", "place-wat-chedi-luang",
          "看大塔外觀。殿內可能較早關。"),
        A("act-go-singh", "2026-12-27", "18:50", 15, "transport", "走到帕辛寺", None,
          "", transport=go("walk", "place-wat-chedi-luang", "place-wat-phra-singh")),
        A("act-singh", "2026-12-27", "19:05", 25, "attraction", "帕辛寺外觀", "place-wat-phra-singh",
          "週日殿內時間以現場為準。"),
        A("act-back-sunday", "2026-12-27", "19:30", 20, "transport", "走回飯店", None,
          "塔佩門到飯店約 1 公里、步行 12–15 分鐘。", transport=go("walk", "place-wat-phra-singh", "place-hotel")),
        A("act-roti", "2026-12-27", "20:30", 30, "food", "選配：Roti Pa Day", "place-roti-pa-day-rotee-pa-day",
          "必比登，每日 18:30–00:00，只收現金。回程順路可當宵夜。MaHoRee 也在步行街旁，座標未查到，不另標。週日 Khao Soi Mae Sai、Lung Khajohn、Magnolia 都休。",
          optional=True, cost=unpriced("餐費未查到，不估算")),

        A("act-work-28", "2026-12-28", "08:00", 540, "other", "遠端上班", "place-hotel",
          "清邁時間 08:00–17:00，對應台灣 09:00–18:00。這段鎖定，不能拖。", locked=True),
        A("act-massage-28", "2026-12-28", "17:15", 60, "other", "選配：Fah Lanna（Loy Kroh）", "place-fah-loi",
          "步行約 3–5 分鐘。若去，晚餐改約 19:00。務必先預約。12/24、12/26 已經有按摩。",
          optional=True, cost=unpriced("按摩價格未查到，不估算")),
        A("act-go-kiti", "2026-12-28", "17:40", 15, "transport", "步行到 Kiti Panit", None,
          "約 700 公尺。若有去按摩，這段改晚一點。", transport=go("walk", "place-hotel", "place-kiti-panit")),
        A("act-kiti", "2026-12-28", "18:00", 100, "food", "晚餐：Kiti Panit", "place-kiti-panit",
          "每日晚餐到 21:30。Baan Landai 古城總店週一休，所以排這間。建議訂位。慶祝晚餐若改 Belén，這晚就換掉。",
          cost=unpriced("餐費未查到，不估算")),
        A("act-go-rabbit", "2026-12-28", "19:40", 20, "transport", "前往 The White Rabbit", None,
          "約 1–1.5 公里。也可改 Tha Phae East，那間座標未查到。", transport=go("walk", "place-kiti-panit", "place-white-rabbit")),
        A("act-rabbit", "2026-12-28", "20:00", 70, "attraction", "The White Rabbit", "place-white-rabbit",
          "藏在老宅樓上。"),
        A("act-bigc-28", "2026-12-28", "21:15", 40, "attraction", "選配：Big C Pantip", "place-big-c-market-pantip",
          "飯店旁約 0.2 公里。多個地圖來源寫每日 09:00–24:00，CMHY 寫到 23:00。", optional=True),
        A("act-back-28", "2026-12-28", "21:20", 15, "transport", "回飯店", None,
          "", transport=go("walk", "place-white-rabbit", "place-hotel")),

        A("act-work-29", "2026-12-29", "08:00", 540, "other", "遠端上班", "place-hotel",
          "清邁時間 08:00–17:00。鎖定。下班後走路去吃飯。", locked=True),
        A("act-go-ekachan", "2026-12-29", "17:40", 15, "transport", "步行到 Ekachan", None,
          "約 400–600 公尺。", transport=go("walk", "place-hotel", "place-ekachan-the-ethnic-thai-cuisine")),
        A("act-ekachan", "2026-12-29", "18:00", 110, "food", "晚餐：Ekachan", "place-ekachan-the-ethnic-thai-cuisine",
          "米其林 Selected。週二晚餐有開。務必訂位。若改訂 Belén，這晚就換掉，酒吧改選配。",
          cost=unpriced("餐費未查到，不估算")),
        A("act-belen", "2026-12-29", "18:00", 120, "food", "選配：Belén 慶祝晚餐", "place-" + slug("Belén by Paulo Airaudo"),
          "一星，InterContinental 2 樓，距飯店約 0.2 公里。每日 17:30–23:00，週三休。可改排 12/28 取代 Kiti Panit，兩晚擇一。須自己提前訂，這頁沒有訂位。",
          optional=True, cost=unpriced("價格未查到，不估算。尚未訂位。")),
        A("act-go-nopha", "2026-12-29", "20:00", 15, "transport", "前往 Nophaburi Bar", None,
          "約 2–2.5 公里。", transport=go("grab", "place-ekachan-the-ethnic-thai-cuisine", "place-nophaburi")),
        A("act-nopha", "2026-12-29", "20:20", 80, "attraction", "Nophaburi Bar", "place-nophaburi",
          "週二有開，週三休。"),
        A("act-bigc-29", "2026-12-29", "21:45", 30, "attraction", "選配：Big C Pantip", "place-big-c-market-pantip",
          "回飯店後可補零食、泡麵、泰奶。", optional=True),

        A("act-work-30", "2026-12-30", "08:00", 240, "other", "在客房遠端上班", "place-hotel",
          "清邁時間 08:00–12:00，對應台灣 09:00–13:00。鎖定。中午前先收好要帶上飛機的行李。", locked=True),
        A("act-checkout", "2026-12-30", "12:00", 12, "lodging", "退房，行李寄放鐘樓櫃台", "place-hotel",
          "已決定 12:00 退房。只帶筆電與當天用品。", locked=True),
        A("act-go-punspace", "2026-12-30", "12:12", 15, "transport", "步行到 Punspace", None,
          "約 1 公里、12–15 分鐘。", transport=go("walk", "place-hotel", "place-punspace")),
        A("act-punspace", "2026-12-30", "12:30", 270, "other", "Punspace 遠端上班到 17:00", "place-punspace",
          "行程寫 12:15 開始。步行過去之後，時間軸從 12:30 起，做到 17:00。這段鎖定。客滿可改 The Story 106 或 Heartwork。",
          locked=True, cost=priced(289, "THB", "unconfirmed", "Time Out 2026 年 1 月寫日票約 289 泰銖起。本次讀官網價目沒有得到數字，出發前再確認。")),
        A("act-go-anusarn", "2026-12-30", "17:15", 20, "transport", "前往阿努薩夜市", None,
          "", transport=go("walk", "place-punspace", "place-anusarn")),
        A("act-anusarn", "2026-12-30", "17:45", 80, "food", "晚餐：阿努薩夜市", "place-anusarn",
          "輕食、伴手禮。不要喝酒。", cost=unpriced("餐費未查到，不估算")),
        A("act-go-bazaar-30", "2026-12-30", "19:05", 10, "transport", "走到清邁夜市", None,
          "昌康路，飯店門口。", transport=go("walk", "place-anusarn", "place-night-bazaar")),
        A("act-bazaar-30", "2026-12-30", "19:15", 60, "attraction", "清邁夜市收尾", "place-night-bazaar",
          "補伴手禮。大量零食先在市區買，機場較貴。"),
        A("act-back-30", "2026-12-30", "20:15", 15, "transport", "走回飯店", None,
          "22:00 前要取到行李。", transport=go("walk", "place-night-bazaar", "place-hotel")),
        A("act-pack-30", "2026-12-30", "20:30", 100, "lodging", "取行李、整裝", "place-hotel",
          "預留緩衝，不再排遠的酒吧。"),
        A("act-go-airport", "2026-12-30", "22:30", 30, "transport", "前往清邁機場", None,
          "約 15 分鐘。目標約 23:00 到。可叫 Grab，或問飯店專車。", transport=go("grab", "place-hotel", "place-cnx")),
        A("act-airport-wait", "2026-12-30", "23:00", 160, "transport", "機場報到與等待", "place-cnx",
          "國際線櫃台常見起飛前 3 小時開、前 60 分鐘截止托運。01:40 的班機約 00:40 截止托運。建議先在航空公司的流程裡完成線上報到，出發前再確認。通關後的免稅店與 PANPURI 機場店可能已經關。退稅要在托運前辦查驗。"),

        A("act-flight-back", "2026-12-31", "01:40", 40, "transport", "AirAsia 起飛", "place-cnx",
          "已訂。CNX 01:40 → TPE 06:15。票價、票號、座位不記入。這 40 分鐘是起飛時段。",
          True, cost=unpriced("已訂，票價不記入"), transport=go("flight", "place-cnx", "place-tpe")),
        A("act-arrive-tpe", "2026-12-31", "06:15", 40, "transport", "抵達台北桃園機場", "place-tpe",
          "落地後的安排不寫在這頁。", tz="Asia/Taipei"),
    ]

    # Validate place ids
    known = {item["id"] for item in places}
    for item in activities:
        if item["placeId"] and item["placeId"] not in known:
            raise SystemExit(f"missing place {item['placeId']} on {item['id']}")
        transport = item["transport"]
        if transport:
            for key in ("fromPlaceId", "toPlaceId"):
                if transport[key] not in known:
                    raise SystemExit(f"missing {key} {transport[key]} on {item['id']}")

    days = [
        ("2026-12-23", "晚班抵達", "清邁", "depart", "起飛與入住", "AirAsia 18:55 台北起飛，22:00 到清邁，入住夜市區。"),
        ("2026-12-24", "山麓與尼曼", "清邁", "temple", "寺廟與尼曼", "補眠後去悟孟寺、班康瓦、咖哩麵與帕拉寺，傍晚在尼曼。"),
        ("2026-12-25", "清萊一日", "清萊", "temple", "白廟藍廟黑屋", "拼團走白廟、黑屋、藍廟，晚上北門夜市與爵士。"),
        ("2026-12-26", "大象與夜市", "清邁", "elephant", "大象", "真心市集早市，午後大象觀察，晚上 Wua Lai。"),
        ("2026-12-27", "茵他儂", "清邁", "peak", "山與夜市", "茵他儂一日團，回程接週日步行街。"),
        ("2026-12-28", "上班後古城", "清邁", "work", "遠端上班", "08:00–17:00 鎖定。晚上 Kiti Panit 與調酒。"),
        ("2026-12-29", "上班後河畔", "清邁", "work", "遠端上班", "08:00–17:00 鎖定。晚上 Ekachan，可改 Belén。"),
        ("2026-12-30", "退房與機場", "清邁", "work", "上班與起飛", "中午退房寄行李，下午在 Punspace 上班，深夜去機場。"),
        ("2026-12-31", "回到台北", "台北", "home", "降落", "01:40 由清邁起飛，06:15 到台北。"),
    ]
    day_rows = [{
        "id": "day-" + date.replace("-", ""),
        "date": date,
        "timezone": "Asia/Bangkok",
        "title": title,
        "city": city,
        "glyph": glyph,
        "glyphLabel": glyph_label,
        "summary": summary,
    } for date, title, city, glyph, glyph_label, summary in days]

    packing_categories = [
        {"id": "scent", "name": "香氛保養", "color": "#F6D27A"},
        {"id": "pharmacy", "name": "7-11／藥妝", "color": "#A8D3E6"},
        {"id": "snack", "name": "零食泡麵", "color": "#F2A497"},
        {"id": "tea", "name": "茶與咖啡", "color": "#B9DAA5"},
        {"id": "craft", "name": "手作文創", "color": "#DED2ED"},
        {"id": "local", "name": "在地食品", "color": "#F4C7AA"},
    ]
    packing = []

    def pack(cid, name, qty, note):
        packing.append({"id": f"pack-{len(packing) + 1:02d}", "categoryId": cid, "name": name, "qty": qty, "note": note})

    pack("scent", "PANPURI 香氛包", 2, "白布金孔雀。分享文推 Bangkok Night。送禮 1–2 個。價格未核。")
    pack("scent", "PANPURI 香水油", 1, "分享文推 CEDRUS ASCENT（無酒精）、Cloudwalker。未核價。")
    pack("scent", "PANPURI 護手霜", 1, "分享文：SILENT FLAME／LUMINOUS DAWN／GOLDEN EMBER。香包加護手霜約 ฿1,500–2,500，未核。")
    pack("scent", "THANN 米糠皂或身體乳", 1, "分享文，未核到。")
    pack("scent", "Erb Rich Milk In Oil", 1, "分享文，未核到。")
    pack("scent", "Journal 芒果糯米飯香水", 1, "分享文說 Central Festival 2 樓有店。未核。")
    pack("pharmacy", "Poy-Sian／Peppermint Field 鼻通", 2, "分享文約 ฿25。未核。")
    pack("pharmacy", "娃娃鼻通棒", 1, "分享文約 ฿50。市集可能排隊。未核。")
    pack("pharmacy", "青草膏 3 入", 1, "分享文約 ฿150。未核。")
    pack("pharmacy", "蛇牌爽身涼感噴霧", 1, "分享文沒寫價格。")
    pack("pharmacy", "MAITHONG 沐浴手套", 1, "分享文 ฿39–105。未核。")
    pack("snack", "Doi Kham 芒果乾", 1, "分享文 ฿65 起。未核。")
    pack("snack", "Bento 辣魷魚片", 2, "分享文約 ฿25。未核。")
    pack("snack", "Koh-Kae 椰奶花生", 2, "分享文約 ฿25。未核。")
    pack("snack", "Mama 泡麵", 3, "船麵、綠咖哩雞、鹹蛋黃。含肉調理包能不能帶回，要看成分。")
    pack("snack", "Hand Brand No.1 迷你香料", 1, "分享文，未核價。")
    pack("tea", "Akha Ama 咖啡豆", 1, "買豆子。未核價。")
    pack("tea", "Doi Tung 咖啡 200g", 1, "分享文 Classic Roast 約 ฿250。未核。")
    pack("tea", "ChaTraMue 紅標泰奶 400g", 1, "分享文約 ฿90。未核。")
    pack("tea", "YODCHA 龍眼紅茶 25 入", 1, "分享文說 Lotus's 較好找。未核。")
    pack("tea", "Monsoon Tea 鐵盒", 1, "分享文，未核價。")
    pack("craft", "Siamaya 手工巧克力", 1, "未核價。")
    pack("craft", "青瓷或漆器", 1, "分享文 ฿300–1,200。易碎，托運。未核。")
    pack("craft", "Bo Sang 紙傘", 0, "村子在東邊約 9 公里，這趟不專程去。想買再改數量。分享文 ฿200–1,500。")
    pack("craft", "瓦萊銀器", 1, "週六夜市。分享文 ฿800–15,000。未核。")
    pack("craft", "泰絲或部落織布", 1, "分享文 ฿250–4,000。未核。")
    pack("craft", "雕刻皂或木雕", 1, "分享文皂 ฿100 起。夜市要問價。")
    pack("local", "Sai Ua 香腸（只現吃）", 0, "含肉製品不能帶回台灣。數量維持 0。")
    pack("local", "Nam Prik Noom 青辣椒醬", 1, "Warorot 有。若含蝦醬或肉，入境規定另看。未核成分。")
    pack("local", "龍眼乾、果乾", 1, "Doi Kham 較穩。未核價。")

    expenses = [
        {"id": "exp-grab", "name": "市區 Grab／計程車", "category": "transport", "amount": None, "currency": "THB", "scope": "person", "status": "unconfirmed", "optional": False, "note": "各段車資都沒查到，不估算。"},
        {"id": "exp-van-in", "name": "飯店機場專車（抵達當晚）", "category": "transport", "amount": 150, "currency": "THB", "scope": "person", "status": "official", "optional": True, "note": "官網寫每人每趟 150 泰銖。也可改 Grab。預設不計入總額。"},
        {"id": "exp-van-out", "name": "飯店機場專車（12/30 深夜）", "category": "transport", "amount": 150, "currency": "THB", "scope": "person", "status": "official", "optional": True, "note": "官網寫每人每趟 150 泰銖。22:30 能不能叫到，出發前問櫃台。"},
    ]

    trip = {
        "version": 1,
        "revision": "2026-12-10a",
        "meta": {
            "id": "trip-2026-chiangmai",
            "name": "2026 清邁獨旅",
            "destinations": "清邁夜市區、古城、尼曼；清萊、大象保護區、茵他儂",
            "travelers": 1,
            "nights": 7,
            "startDate": "2026-12-23",
            "endDate": "2026-12-31",
        },
        "packingNote": "價格來自 2026-12-08 的分享文，多數未核對。勾選存在這個瀏覽器。含肉製品不要帶回台灣。",
        "days": day_rows,
        "places": [{k: item[k] for k in ("id", "name", "address", "hours", "note", "lat", "lng", "kind")} for item in places],
        "activities": activities,
        "expenses": expenses,
        "packingCategories": packing_categories,
        "packing": packing,
        "rates": {
            "asOf": "2026-12-09",
            "status": "quoted",
            "source": "fawazahmed0/currency-api 公開中價，不是銀行牌告。1 泰銖換算新台幣後四捨五入到小數 6 位。",
            "twdPer": {"THB": 0.973579, "TWD": 1},
        },
        "assumptions": [
            "一人自由行。時區 Asia/Bangkok。台灣慢 1 小時：清邁 08:00 是台灣 09:00。",
            "去程 AirAsia 12/23 台北 18:55 到清邁 22:00。回程 12/31 清邁 01:40 到台北 06:15。都已訂，票價與票號不寫在這頁。",
            "住宿是杜昂塔灣酒店，132 Loy Kroh Rd。已訂。12/23 晚入住，12/30 中午 12:00 退房，行李寄放鐘樓櫃台。",
            "12/28 到 12/30 的 08:00–17:00 遠端上班是鎖定時段。12/30 中午退房後，下午改到 Punspace 做到 17:00，這段也鎖定。",
            "12/24 到 12/27 是自由活動。清萊、大象、茵他儂用拼團，不單人包車。",
            "車程沒有即時路況。有預先向公開 OSRM 要過線形的路段會畫在路上，其餘短距離用直線。",
            "餐費、按摩、Grab 都沒有查到價格，不估算。有寫數字的，狀態會標已查價、官方公開、待確認或估算。",
            "匯率用 2026-12-09 的公開中價，可以改，畫面上會留下日期。先把同一幣別加總，再換成新台幣，最後才取整。",
            "米其林清單依行程頁：一星 1、必比登 20、2027 Selected 33。2026 才有、2027 官方頁沒列的分開標。",
            "地圖底圖是 OpenStreetMap，沒有金鑰，畫面做了灰階。Google 地圖只放外部連結。",
        ],
        "openQuestions": [
            "12/24 要維持帕拉寺，還是改上素貼山雙龍寺。",
            "12/25 清萊拼團是否還有位，最少 2 人會不會取消。",
            "12/26 大象自然公園午後場是否訂得到。訂不到就不要改去要共浴的園區。",
            "12/28 或 12/29 要不要把晚餐改成 Belén。兩晚擇一，12/30 週三公休。",
            "12/30 下午 Punspace 若滿了，改 The Story 106 或 Heartwork。",
            "Let’s Relax、Tong Tem Toh、Continental、Calm Suriwong、MaHoRee 還沒有可靠座標。",
        ],
        "checklist": [
            {"id": "chk-chiangrai", "text": "清萊拼團確認 12/25 有位，並填飯店地址", "meta": "最少 2 人成團。選含白廟、黑屋、藍廟的方案。", "done": False},
            {"id": "chk-enp", "text": "向 Elephant Nature Park 官網訂午後場", "meta": "2,500 泰銖／人，12:00–12:30 接。不要訂會跟真心市集衝突的早場。", "done": False},
            {"id": "chk-inthanon", "text": "茵他儂團確認 12/27，請放到塔佩門", "meta": "好接週日步行街。", "done": False},
            {"id": "chk-relax", "text": "Let’s Relax 至少提前 24 小時", "meta": "尼曼 3 巷。座標還沒找到。", "done": False},
            {"id": "chk-dinner", "text": "Kiti Panit、Ekachan 訂位；Belén 若要去就自己訂", "meta": "Belén 週三休。12/28 與 12/29 擇一。", "done": False},
            {"id": "chk-massage", "text": "Fah Lanna 或 Calm 若要去就先預約", "meta": "不把電話號碼寫在這頁。", "done": False},
            {"id": "chk-airport", "text": "12/30 22:00 前回飯店，22:30 出發", "meta": "行李在鐘樓櫃台。托運約 00:40 截止。", "done": False},
        ],
        "links": [
            {"title": "杜昂塔灣酒店", "href": "https://www.duangtawanhotelchiangmai.com/"},
            {"title": "飯店常見問題", "href": "https://www.duangtawanhotelchiangmai.com/faqs.html"},
            {"title": "AirAsia 行動報到", "href": "https://www.airasia.com/aa/mobile-check-in/index.html"},
            {"title": "Elephant Nature Park 預約", "href": "https://elephantnaturepark.org/book-now/"},
            {"title": "KKday 清萊一日遊", "href": "https://www.kkday.com/zh-tw/product/149661-chiang-rai-day-tour-from-chiang-mai-thailand"},
            {"title": "KKday 茵他儂一日遊", "href": "https://www.kkday.com/zh-tw/product/125948-doi-inthanon-national-park-highest-point-in-thailand-tour-chiang-mai"},
            {"title": "Punspace", "href": "https://www.punspace.com/"},
            {"title": "Fah Lanna 據點", "href": "https://fahlanna.com/location/"},
        ],
    }

    (ROOT / "src/data/trip.json").write_text(json.dumps(trip, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "src/data/catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"places {len(places)} activities {len(activities)} michelin {len(michelin)} unresolved {len(unresolved)}")


if __name__ == "__main__":
    main()
