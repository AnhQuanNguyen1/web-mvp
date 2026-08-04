from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
SCREENSHOTS = DOCS / "screenshots"
OUT = DOCS / "Roomie_Product_Requirements_UX_User_Story.docx"
FLOW = SCREENSHOTS / "roomie-user-flow.png"


PRIMARY = RGBColor(19, 111, 93)
DARK = RGBColor(34, 45, 50)
MUTED = RGBColor(102, 112, 133)
LIGHT = "E9F6F2"


def font(size=10.5, bold=False, color=None):
    from docx.shared import Pt

    rfont = Pt(size)
    return rfont, bold, color


def set_run(run, size=10.5, bold=False, color=None):
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.bold = bold
    if color:
        run.font.color.rgb = color


def add_para(doc, text="", size=10.5, bold=False, color=None, align=None, space_after=4):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if align is not None:
        p.alignment = align
    r = p.add_run(text)
    set_run(r, size=size, bold=bold, color=color)
    return p


def add_heading(doc, text, level=1):
    p = doc.add_heading("", level=level)
    r = p.add_run(text)
    set_run(r, size=16 if level == 1 else 13, bold=True, color=PRIMARY if level == 1 else DARK)
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(5)
    return p


def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell(cell, text, bold=False, fill=None, size=9.3):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    set_run(r, size=size, bold=bold, color=DARK)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
    if fill:
        shade(cell, fill)


def add_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        set_cell(hdr[i], h, bold=True, fill=LIGHT, size=9.2)
    for row in rows:
        cells = table.add_row().cells
        for i, val in enumerate(row):
            set_cell(cells[i], str(val), size=8.7)
    if widths:
        for row in table.rows:
            for idx, width in enumerate(widths):
                row.cells[idx].width = Inches(width)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return table


def add_bullets(doc, items):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(item)
        set_run(r, size=10)


def create_flow_chart():
    SCREENSHOTS.mkdir(parents=True, exist_ok=True)
    W, H = 1600, 900
    img = Image.new("RGB", (W, H), "#F7FBFA")
    d = ImageDraw.Draw(img)
    try:
        title_font = ImageFont.truetype("arialbd.ttf", 44)
        box_font = ImageFont.truetype("arial.ttf", 26)
        small_font = ImageFont.truetype("arial.ttf", 22)
    except Exception:
        title_font = box_font = small_font = ImageFont.load_default()

    d.text((70, 45), "Roomie.vn - User Flow", fill="#12332D", font=title_font)
    boxes = [
        (70, 160, 320, 280, "Trang chu\nQuick match"),
        (405, 160, 655, 280, "Loc tin\nKhu vuc, gia, gu"),
        (740, 160, 990, 280, "Xem ket qua\n% hop gu"),
        (1075, 160, 1325, 280, "Chi tiet tin\nAnh, video, phi"),
        (1075, 405, 1325, 525, "Lien he / Chat\nThong tin chu phong"),
        (740, 405, 990, 525, "Di xem phong\nTrao doi hai ben"),
        (405, 405, 655, 525, "Danh gia\nBao cao neu can"),
        (70, 405, 320, 525, "Dang nhap\nDang ky demo"),
        (70, 650, 320, 770, "Dang tin\nUpload anh/video"),
        (405, 650, 655, 770, "Tin cua toi\nQuan ly bai dang"),
    ]

    def arrow(x1, y1, x2, y2):
        d.line((x1, y1, x2, y2), fill="#287565", width=6)
        import math

        ang = math.atan2(y2 - y1, x2 - x1)
        pts = []
        for a in (ang + 2.55, ang - 2.55):
            pts.append((x2 + 24 * math.cos(a), y2 + 24 * math.sin(a)))
        d.polygon([(x2, y2), pts[0], pts[1]], fill="#287565")

    for x1, y1, x2, y2, text in boxes:
        d.rounded_rectangle((x1, y1, x2, y2), radius=24, fill="#FFFFFF", outline="#8DD3C0", width=4)
        lines = text.split("\n")
        yy = y1 + 28
        for line in lines:
            bbox = d.textbbox((0, 0), line, font=box_font)
            d.text((x1 + (x2 - x1 - (bbox[2] - bbox[0])) / 2, yy), line, fill="#173B35", font=box_font)
            yy += 34

    arrow(320, 220, 405, 220)
    arrow(655, 220, 740, 220)
    arrow(990, 220, 1075, 220)
    arrow(1200, 280, 1200, 405)
    arrow(1075, 465, 990, 465)
    arrow(740, 465, 655, 465)
    arrow(405, 465, 320, 465)
    arrow(195, 525, 195, 650)
    arrow(320, 710, 405, 710)
    d.text((725, 705), "Nhanh: xem tin -> lien he. Chu phong: dang nhap -> dang tin -> theo doi tin cua toi.",
           fill="#536862", font=small_font)
    img.save(FLOW)


def add_image(doc, path, caption, width=5.9):
    if not path.exists():
        return False
    try:
        with Image.open(path) as im:
            if im.size[0] < 100 or im.size[1] < 100:
                return False
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run()
        run.add_picture(str(path), width=Inches(width))
        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(8)
        r = cap.add_run(caption)
        set_run(r, size=8.5, italic=False, color=MUTED)
        return True
    except Exception:
        return False


def build():
    DOCS.mkdir(exist_ok=True)
    SCREENSHOTS.mkdir(parents=True, exist_ok=True)
    create_flow_chart()

    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)

    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(10.2)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("ROOMIE.VN")
    set_run(r, size=24, bold=True, color=PRIMARY)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Product Requirements, UX/UI & User Story")
    set_run(r, size=17, bold=True, color=DARK)
    add_para(doc, "Website MVP tìm phòng trọ và người ở ghép tại Hà Nội", size=11, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_para(doc, "Ngày lập: 03/08/2026 | Phạm vi: bản demo frontend + backend lưu dữ liệu JSON/localStorage", size=9.5, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER)

    add_heading(doc, "Tóm Tắt", 1)
    add_para(doc, "Roomie.vn là website hỗ trợ tìm phòng trọ, tìm người ở ghép và đăng ký ở ghép. Điểm khác biệt của sản phẩm là tìm kiếm theo cả nhu cầu thuê phòng lẫn mức độ hợp tính cách, giúp người dùng giảm rủi ro khi ở chung.")
    add_bullets(doc, [
        "Đối tượng chính: sinh viên, người mới đi làm, chủ phòng nhỏ lẻ và người đang cần nhượng/chuyển phòng.",
        "Dữ liệu hiện tại phục vụ demo: tin đăng mẫu, tài khoản demo, tin nhắn, bình luận, đánh giá và ảnh phòng minh họa.",
        "Giới hạn cần nói rõ khi trình bày: MVP chưa dùng database production, chưa đồng bộ real-time giữa nhiều người dùng như một hệ thống thương mại thật.",
    ])

    add_heading(doc, "1. Product Requirements", 1)
    add_heading(doc, "1.1 Mục Tiêu Sản Phẩm", 2)
    add_bullets(doc, [
        "Giúp người thuê tìm tin phù hợp theo khu vực, ngân sách, tiện ích, số người ở, giới tính và tính cách mong muốn.",
        "Giúp người đăng phòng hoặc tìm bạn ở ghép tạo tin nhanh, có ảnh/video thực tế, chi phí rõ ràng và thông tin liên hệ minh bạch.",
        "Tăng độ tin cậy bằng điểm uy tín, xác minh tài khoản, đánh giá bài đăng và cơ chế báo cáo tin đáng ngờ.",
        "Tạo trải nghiệm demo đủ hoàn chỉnh cho bài cuối kỳ: có giao diện, dữ liệu, luồng đăng nhập, đăng tin, chat và backend lưu tạm.",
    ])

    add_heading(doc, "1.2 Phạm Vi MVP", 2)
    add_table(doc, ["Hạng mục", "Mô tả trong MVP"], [
        ("Frontend", "Một trang web responsive gồm trang chủ, tìm kiếm, bảng tin, an toàn, cách hoạt động, giới thiệu, FAQ, modal chi tiết, modal đăng nhập/đăng tin và hộp chat."),
        ("Backend", "Node.js server cung cấp API bootstrap, đăng tin, upload ảnh/video, chat, bình luận, đánh giá, báo cáo và contact form."),
        ("Lưu trữ", "Dữ liệu demo lưu trong JSON ở server và localStorage ở trình duyệt để thuận tiện chạy trên máy cá nhân."),
        ("Dữ liệu mẫu", "42 tin mẫu, ảnh phòng thực tế, khu vực Hà Nội, tiện ích, tính cách, bài cộng đồng và nguồn tham khảo."),
    ], widths=[1.4, 5.7])

    add_heading(doc, "1.3 Bảng MoSCoW", 2)
    add_table(doc, ["Mức ưu tiên", "Yêu cầu sản phẩm", "Lý do"], [
        ("Must", "Tìm/lọc tin theo loại nhu cầu, khu vực, giá, số người, VSKK, nội thất, tiện ích, giới tính và tính cách.", "Đây là chức năng lõi của website tìm phòng."),
        ("Must", "Ô ghép nhanh cho chọn 3 tính cách và tự cập nhật số tin phù hợp.", "Tạo điểm khác biệt so với trang đăng tin thông thường."),
        ("Must", "Card tin đăng có ảnh, giá, phí, vị trí, điểm hợp gu, đánh giá, mức xác minh và nút xem chi tiết.", "Người dùng cần ra quyết định nhanh từ danh sách."),
        ("Must", "Chi tiết tin có ảnh/video, phân tích tiền phòng, điện, nước, dịch vụ, gửi xe, mô tả, chủ phòng và cảnh báo an toàn.", "Giảm hiểu nhầm về tổng chi phí và độ tin cậy."),
        ("Must", "Đăng nhập/đăng ký demo, đăng tin mới, upload ảnh từ thiết bị và upload video.", "Cho phép người dùng hoàn thành vòng đời cơ bản của sản phẩm."),
        ("Must", "Chat/liên hệ không tự spam AI, hiển thị thông tin chủ phòng để hai bên tự trao đổi.", "Phù hợp phản hồi thực tế từ thử nghiệm."),
        ("Must", "Tài khoản xem được 'Tin của tôi', tránh tự chat với chính bài đăng của mình.", "Cần cho trải nghiệm sau khi đăng nhập lại."),
        ("Must", "Đánh giá bài đăng với tài khoản đã xác minh và không cho tự đánh giá tin của mình.", "Tăng niềm tin và hạn chế thao túng."),
        ("Should", "Bảng tin cộng đồng có bình luận, like và nút giải thích vì sao bài được xếp hạng cao.", "Giúp trình bày thuật toán ranking cho giảng viên."),
        ("Should", "4 lớp an toàn: email, số điện thoại, CCCD/eKYC demo, quét trùng ảnh/giới hạn đăng tin.", "Làm rõ hướng chống lừa đảo của sản phẩm."),
        ("Should", "Giao diện responsive, font dễ đọc, màu sắc cân đối và có chuyển động nhẹ.", "Nâng chất lượng thẩm mỹ và khả năng dùng trên điện thoại."),
        ("Could", "Bản đồ vị trí, lưu tin yêu thích, thông báo, tìm kiếm đã lưu, trang quản trị duyệt tin.", "Có giá trị nhưng chưa bắt buộc cho MVP cuối kỳ."),
        ("Could", "Xác minh CCCD thật, thanh toán giữ chỗ, hợp đồng điện tử, realtime chat.", "Phù hợp giai đoạn mở rộng sau demo."),
        ("Won't", "Không cam kết dữ liệu đồng bộ production giữa mọi người dùng, không lưu CCCD thật, không xử lý thanh toán thật.", "Tránh hứa vượt quá phạm vi MVP hiện tại."),
    ], widths=[1.0, 4.2, 2.0])

    add_heading(doc, "1.4 Đặc Tả Theo Màn Hình", 2)
    add_table(doc, ["Màn hình", "Thành phần chính", "Hành vi mong đợi"], [
        ("Trang chủ", "Header, hero, ô ghép nhanh, CTA tìm phòng/đăng tin.", "Người dùng chọn tính cách, số tin phù hợp cập nhật ngay, có thể chuyển tới khu tìm kiếm."),
        ("Tìm kiếm", "3 tab nhu cầu, bộ lọc, thanh sort, lưới card tin đăng.", "Lọc tức thời theo điều kiện, sort theo mới nhất, giá, hợp gu, uy tín hoặc độ hot."),
        ("Chi tiết tin", "Gallery ảnh/video, thông tin phòng, phí, chủ phòng, đánh giá, báo cáo.", "Mở từ card, xem đủ chi phí và liên hệ; video/ảnh thật của người đăng không bị bịa thêm."),
        ("Đăng nhập/Đăng ký", "Modal ở giữa màn hình, form lấy thông tin cơ bản.", "Đăng ký chỉ thu thông tin demo, không bắt xác minh CCCD thật."),
        ("Đăng tin", "Form tiêu đề, loại tin, khu vực, tiền phòng, điện, nước, dịch vụ, ảnh, video.", "Đăng xong tin xuất hiện trong kết quả và trong mục Tin của tôi."),
        ("Hộp thư/Chat", "Drawer bên phải, nút X để ẩn, thẻ thông tin chủ phòng.", "Người dùng tự nhắn, AI chỉ gợi ý ngắn khi cần và không lặp câu trả lời."),
        ("Bảng tin", "Bài cộng đồng, like, comment, lý do xếp hạng.", "Hiển thị thuật toán ưu tiên bài mới, người uy tín, tin được quan tâm."),
        ("An toàn", "Thang xác thực, điểm uy tín, báo cáo.", "Giải thích cách giảm lừa đảo và hiển thị trạng thái xác minh."),
        ("Backend/API", "Upload, listings, reviews, chat, comments, reports, contact.", "Lưu dữ liệu demo vào JSON để refresh vẫn còn thông tin trên cùng máy/server."),
    ], widths=[1.35, 2.55, 3.25])

    add_heading(doc, "1.5 Yêu Cầu Phi Chức Năng", 2)
    add_table(doc, ["Nhóm", "Yêu cầu"], [
        ("Usability", "Các thao tác chính không quá 2-3 bước: tìm tin, xem chi tiết, liên hệ, đăng tin."),
        ("Responsive", "Hoạt động trên desktop và mobile; modal, drawer, card và filter không tràn chữ."),
        ("Performance", "Dữ liệu demo tải nhanh, lọc/sort ở phía client để phản hồi tức thì."),
        ("Security/Privacy", "Không lưu giấy tờ thật trong MVP; upload có giới hạn dung lượng và số lượng."),
        ("Maintainability", "Tách cấu trúc HTML, CSS, dữ liệu mẫu, logic client và server Node.js."),
    ], widths=[1.4, 5.7])

    add_heading(doc, "2. UX/UI & User Story", 1)
    add_heading(doc, "2.1 Chân Dung Người Dùng", 2)
    add_table(doc, ["Nhóm người dùng", "Nhu cầu", "Điểm đau"], [
        ("Người thuê phòng", "Tìm phòng đúng ngân sách, gần khu học/làm, hợp thói quen sinh hoạt.", "Sợ lừa đảo, chi phí phát sinh, bạn cùng phòng không hợp."),
        ("Người tìm bạn ở ghép", "Tìm người chia tiền phòng và hợp tính cách.", "Khó đánh giá người lạ chỉ qua vài dòng mô tả."),
        ("Chủ phòng/người nhượng phòng", "Đăng tin nhanh, có ảnh/video, nhận liên hệ rõ ràng.", "Bị hỏi lặp lại nhiều thông tin, khó tạo niềm tin."),
        ("Người quản trị demo", "Theo dõi bài đăng, báo cáo, đánh giá và chất lượng dữ liệu.", "Cần chứng minh luồng sản phẩm có logic an toàn."),
    ], widths=[1.7, 2.65, 2.65])

    add_heading(doc, "2.2 Sơ Đồ Luồng", 2)
    add_image(doc, FLOW, "Hình 1. Sơ đồ luồng chính của Roomie.vn.", width=6.3)

    add_heading(doc, "2.3 Ảnh Giao Diện", 2)
    images = [
        (ROOT / "preview-desktop.png", "Hình 2. Trang chủ desktop: hero, ghép nhanh và CTA chính."),
        (ROOT / "preview-mobile.png", "Hình 3. Giao diện mobile: bố cục co giãn cho màn hình nhỏ."),
        (SCREENSHOTS / "01-hero.png", "Hình 4. Ảnh chụp trang web thật khi chạy local/public tunnel."),
        (SCREENSHOTS / "page-01.png", "Hình 5. Khu vực đầu trang và thông điệp sản phẩm khi in/chụp toàn trang."),
        (SCREENSHOTS / "page-02.png", "Hình 6. Phần tìm kiếm/kết quả trong bản chụp trang."),
        (SCREENSHOTS / "page-06.png", "Hình 7. Các khối nội dung phụ trợ trong bản chụp trang."),
        (ROOT / "images" / "real" / "room-01-pexels-max-vakhtbovych.jpeg", "Hình 8. Ảnh phòng thực tế dùng trong card/chi tiết tin đăng."),
        (ROOT / "images" / "roomie-hero-room.png", "Hình 9. Ảnh nền hero minh họa không gian phòng trọ."),
    ]
    count = 0
    for path, caption in images:
        if add_image(doc, path, caption, width=5.8 if count else 6.0):
            count += 1

    add_heading(doc, "2.4 Bảng User Story", 2)
    add_table(doc, ["ID", "Vai trò", "User story", "Ưu tiên", "Acceptance criteria"], [
        ("US01", "Người thuê", "Tôi muốn chọn 3 tính cách quan tâm để hệ thống báo ngay số tin hợp gu.", "Must", "Khi chọn/bỏ chọn tính cách, số tin phù hợp thay đổi không cần bấm submit."),
        ("US02", "Người thuê", "Tôi muốn lọc phòng theo khu vực, giá, tiện ích, VSKK và số người ở.", "Must", "Danh sách chỉ hiển thị tin thỏa điều kiện đã chọn."),
        ("US03", "Người thuê", "Tôi muốn sắp xếp kết quả theo hợp gu, mới nhất, giá hoặc uy tín.", "Must", "Chọn sort nào thì thứ tự card thay đổi đúng tiêu chí."),
        ("US04", "Người thuê", "Tôi muốn xem chi tiết tin để biết ảnh/video, phí điện nước, dịch vụ và chủ phòng.", "Must", "Modal chi tiết hiển thị đủ giá thuê, phí phụ, mô tả, liên hệ và đánh giá."),
        ("US05", "Khách chưa đăng nhập", "Tôi muốn đăng ký/đăng nhập nhanh bằng thông tin cơ bản.", "Must", "Modal nằm giữa màn hình; đăng ký không yêu cầu xác minh thật."),
        ("US06", "Người đăng tin", "Tôi muốn đăng tin với ảnh từ thiết bị và một video nếu có.", "Must", "Ảnh cũ không mất khi thêm ảnh mới; tin mới xuất hiện sau khi đăng."),
        ("US07", "Người đăng tin", "Tôi muốn nhập riêng tiền phòng, điện, nước, dịch vụ, gửi xe.", "Must", "Card và chi tiết không gộp sai tiền phòng với phí dịch vụ."),
        ("US08", "Người đăng tin", "Tôi muốn đăng nhập lại và xem các tin mình đã đăng.", "Must", "Mục Tin của tôi hiển thị đúng bài của tài khoản hiện tại."),
        ("US09", "Người dùng", "Tôi muốn mở hộp chat để xem thông tin chủ phòng và tự liên hệ.", "Must", "Drawer bên phải có nút X; không tự chat với chính mình; AI không spam câu lặp."),
        ("US10", "Thành viên cộng đồng", "Tôi muốn đọc bảng tin, bình luận và xem lý do bài được ưu tiên.", "Should", "Bài có nút giải thích xếp hạng và ô bình luận hoạt động."),
        ("US11", "Tài khoản đã xác minh", "Tôi muốn đánh giá bài đăng để người sau tham khảo.", "Should", "Chỉ tài khoản phù hợp được đánh giá; không tự đánh giá tin của mình."),
        ("US12", "Người dùng mobile", "Tôi muốn dùng toàn bộ web trên điện thoại.", "Should", "Header, bộ lọc, card, modal và chat không bị tràn hoặc che nội dung."),
    ], widths=[0.55, 1.15, 3.0, 0.75, 2.1])

    add_heading(doc, "2.5 Checklist Ảnh Cần Có Khi Nộp", 2)
    add_table(doc, ["STT", "Ảnh nên chụp", "Mục đích"], [
        ("1", "Trang chủ desktop", "Chứng minh nhận diện sản phẩm và quick match."),
        ("2", "Trang tìm kiếm + bộ lọc", "Chứng minh chức năng lọc/sort."),
        ("3", "Card và modal chi tiết tin", "Chứng minh thông tin phòng, phí, ảnh/video, đánh giá."),
        ("4", "Modal đăng nhập/đăng ký", "Chứng minh luồng tài khoản."),
        ("5", "Form đăng tin có upload ảnh/video", "Chứng minh người dùng tạo nội dung."),
        ("6", "Hộp chat bên phải", "Chứng minh luồng liên hệ chủ phòng."),
        ("7", "Bảng tin cộng đồng + lý do xếp hạng", "Chứng minh thuật toán feed có giải thích."),
        ("8", "Mobile responsive", "Chứng minh giao diện hoạt động trên điện thoại."),
    ], widths=[0.55, 2.7, 3.8])

    add_heading(doc, "Ghi Chú Khi Trình Bày", 1)
    add_bullets(doc, [
        "Nên nói rõ đây là MVP demo có backend Node.js và file JSON để lưu tạm, chưa phải hệ thống cloud/database production.",
        "Nếu demo qua cloudflared/ngrok, link public chỉ sống khi máy đang bật và server local còn chạy.",
        "Các phần như CCCD/eKYC, chống lừa đảo tự động và realtime chat là hướng mở rộng, không nên trình bày như đã vận hành thật.",
    ])

    doc.save(OUT)
    print(OUT)


if __name__ == "__main__":
    build()
