export interface SeedTemplateItem {
  code: string;
  title: string;
  partyName: string;
  notes: string;
  contentHtml: string;
}

export const INITIAL_DOCUMENT_TEMPLATES: SeedTemplateItem[] = [
  {
    code: "BM-01",
    title: "Hợp đồng Bảo trì Định kỳ Thiết bị Công nghiệp (AMC)",
    partyName: "Khối Kinh doanh — Cảng & Nhà máy",
    notes: "Bản chuẩn đầy đủ 9 điều theo Bộ luật Dân sự 2015 & Luật Thương mại 2005. Dùng cho hợp đồng bảo trì định kỳ cẩu giàn, cầu trục, thiết bị nâng hạ, dây chuyền F&B.",
    contentHtml: `HỢP ĐỒNG DỊCH VỤ BẢO TRÌ ĐỊNH KỲ THIẾT BỊ CÔNG NGHIỆP (AMC)

Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;
Căn cứ Luật Thương mại số 36/2005/QH11 ngày 14/06/2005;
Căn cứ nhu cầu và năng lực thực tế của hai bên;

Hôm nay, ngày ...... tháng ...... năm 2026, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (BÊN SỬ DỤNG DỊCH VỤ): ....................................................................
- Địa chỉ trụ sở: ....................................................................................
- Mã số thuế: .................................... Điện thoại: ....................................
- Người đại diện: Ông/Bà .................................... — Chức vụ: ....................................
- Tài khoản ngân hàng: .................................... tại Ngân hàng: ....................................

BÊN B (NHÀ THẦU BẢO TRÌ): CÔNG TY TNHH MAINTECH VIETNAM
- Địa chỉ trụ sở: 25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Mã số thuế: 3702888448 — Điện thoại: +84 918 458 399 — Email: maintechvietnam@gmail.com
- Người đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc
- Tài khoản ngân hàng: .................................... tại Ngân hàng: ....................................

Sau khi bàn bạc, hai bên thống nhất ký kết Hợp đồng Dịch vụ Bảo trì Định kỳ (AMC) với các điều khoản chi tiết như sau:

ĐIỀU 1. PHẠM VI DỊCH VỤ & DANH MỤC THIẾT BỊ
1.1. Bên B nhận thực hiện dịch vụ kiểm tra, bảo dưỡng phòng ngừa (Preventive Maintenance) và hỗ trợ xử lý sự cố cho danh mục thiết bị của Bên A (cẩu giàn RTG, Reach Stacker, cầu trục, thiết bị nâng hạ hoặc dây chuyền nhà máy) theo Phụ lục 01 đính kèm.
1.2. Hạng mục bảo trì định kỳ bao gồm:
   a) Kiểm tra hệ thống cơ khí, kết cấu thép, cáp tải, phanh, hộp số, bôi trơn định kỳ;
   b) Kiểm tra hệ thống thủy lực, bơm, van, áp suất, lọc dầu và phát hiện rò rỉ;
   c) Kiểm tra hệ thống điện động lực, tủ điều khiển, PLC, cảm biến an toàn, công tắc hành trình;
   d) Hiệu chỉnh thông số vận hành, chạy thử tải không tải/có tải và lập Biên bản kỹ thuật kèm khuyến nghị thay thế vật tư hao mòn.
1.3. Chi phí vật tư, phụ tùng thay thế (nếu phát sinh ngoài vật tư tiêu hao cơ bản) sẽ được Bên B báo giá riêng và chỉ thực hiện sau khi Bên A phê duyệt bằng văn bản/email.

ĐIỀU 2. CHU KỲ BẢO TRÌ & CAM KẾT CHẤT LƯỢNG (SLA)
2.1. Chu kỳ bảo trì định kỳ: [ ] Hàng tháng  [ ] Hàng quý  [ ] 06 tháng/lần, theo lịch thống nhất trước tối thiểu 05 ngày làm việc.
2.2. Cam kết thời gian phản hồi sự cố khẩn cấp (SLA):
   - Hỗ trợ chẩn đoán kỹ thuật từ xa (điện thoại/Zalo/Online): trong vòng 02 giờ kể từ khi nhận thông báo.
   - Cử kỹ sư có mặt tại hiện trường (khu vực phía Nam): trong vòng 24 giờ kể từ khi xác nhận sự cố.

ĐIỀU 3. GIÁ TRỊ HỢP ĐỒNG & PHƯƠNG THỨC THANH TOÁN
3.1. Phí dịch vụ bảo trì định kỳ: .................................... VNĐ / [Quý / Năm] (Bằng chữ: ....................................................................). Giá trên chưa bao gồm / đã bao gồm thuế GTGT (VAT) theo quy định hiện hành.
3.2. Phương thức thanh toán: Chuyển khoản ngân hàng bằng VNĐ.
3.3. Thời hạn thanh toán: Trong vòng 30 ngày kể từ ngày hai bên ký Biên bản nghiệm thu từng kỳ bảo trì và Bên B cung cấp đầy đủ hóa đơn GTGT hợp lệ.
3.4. Trường hợp Bên A chậm thanh toán quá 15 ngày so với thời hạn trên mà không có lý do chính đáng, Bên B có quyền tạm ngưng lịch bảo trì kỳ tiếp theo và áp dụng lãi suất chậm trả 0,05%/ngày trên số tiền chậm thanh toán.

ĐIỀU 4. QUYỀN VÀ NGHĨA VỤ CỦA BÊN A
4.1. Bàn giao mặt bằng, lịch dừng thiết bị an toàn đúng thời gian đã thống nhất để kỹ sư Bên B thực hiện bảo trì.
4.2. Cử cán bộ kỹ thuật phối hợp giám sát, chứng kiến và ký Biên bản nghiệm thu ngay sau khi hoàn thành từng đợt bảo trì.
4.3. Thanh toán đầy đủ, đúng hạn theo Điều 3 của Hợp đồng.

ĐIỀU 5. QUYỀN VÀ NGHĨA VỤ CỦA BÊN B
5.1. Bố trí đội ngũ kỹ sư có trình độ chuyên môn, chứng chỉ hãng và chứng chỉ an toàn lao động hợp lệ để thực hiện dịch vụ.
5.2. Cung cấp đầy đủ dụng cụ kiểm tra, thiết bị chẩn đoán chuyên dụng và trang bị bảo hộ lao động (PPE) cho nhân sự.
5.3. Bàn giao Báo cáo kỹ thuật & Biên bản nghiệm thu (có hình ảnh trước – sau và danh mục cảnh báo linh kiện sắp đến hạn thay) trong vòng 03 ngày làm việc sau mỗi kỳ bảo trì.

ĐIỀU 6. AN TOÀN LAO ĐỘNG & BẢO HIỂM
6.1. Nhân sự Bên B tuyệt đối tuân thủ nội quy an toàn lao động, PCCC, quy định ra vào cảng/nhà máy của Bên A.
6.2. Bên B chịu trách nhiệm mua bảo hiểm tai nạn lao động cho nhân sự của mình trong suốt quá trình thi công tại hiện trường Bên A.

ĐIỀU 7. BẢO MẬT THÔNG TIN & BẤT KHẢ KHÁNG
7.1. Hai bên cam kết bảo mật toàn bộ thông tin kỹ thuật, quy trình sản xuất và giá trị hợp đồng, không tiết lộ cho bên thứ ba khi chưa có sự đồng ý bằng văn bản.
7.2. Sự kiện bất khả kháng (thiên tai, bão lũ, dịch bệnh, lệnh phong tỏa của cơ quan nhà nước) làm ảnh hưởng tiến độ sẽ được hai bên thông báo bằng văn bản trong vòng 48 giờ để thống nhất điều chỉnh lịch phù hợp.

ĐIỀU 8. THỜI HẠN HỢP ĐỒNG & GIA HẠN
8.1. Hợp đồng có hiệu lực 12 tháng, kể từ ngày .../.../2026 đến hết ngày .../.../2027.
8.2. Trước ngày hết hạn 30 ngày, hai bên sẽ rà soát chất lượng dịch vụ và ký Phụ lục gia hạn nếu có nhu cầu tiếp tục hợp tác.
8.3. Mỗi bên có quyền chấm dứt hợp đồng trước hạn bằng văn bản thông báo trước ít nhất 30 ngày và hoàn tất đối chiếu công nợ đã thực hiện.

ĐIỀU 9. GIẢI QUYẾT TRANH CHẤP & HIỆU LỰC THI HÀNH
9.1. Mọi tranh chấp phát sinh ưu tiên giải quyết thông qua thương lượng, hòa giải. Nếu không đạt được thỏa thuận trong vòng 30 ngày, một trong hai bên có quyền đưa vụ việc ra Tòa án nhân dân có thẩm quyền tại Việt Nam giải quyết.
9.2. Hợp đồng được lập thành 02 (hai) bản tiếng Việt có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản và có hiệu lực kể từ ngày ký.`,
  },
  {
    code: "BM-02",
    title: "Hợp đồng Dịch vụ Kỹ thuật, Sửa chữa & Lắp đặt",
    partyName: "Khối Kinh doanh — Dự án & Sửa chữa",
    notes: "Bản chuẩn đầy đủ 9 điều có điều khoản tạm ứng 30%, bảo hành 06 tháng, giới hạn trách nhiệm và nghiệm thu thanh toán.",
    contentHtml: `HỢP ĐỒNG DỊCH VỤ KỸ THUẬT, SỬA CHỮA & LẮP ĐẶT THIẾT BỊ

Căn cứ Bộ luật Dân sự số 91/2015/QH13 và Luật Thương mại số 36/2005/QH11;
Căn cứ Bảng báo giá số ............ ngày .../.../2026 đã được hai bên thống nhất;

Hôm nay, ngày ...... tháng ...... năm 2026, chúng tôi gồm:

BÊN A (BÊN THUÊ DỊCH VỤ): ....................................................................
- Địa chỉ: ....................................................................................
- Mã số thuế: .................................... Điện thoại: ....................................
- Người đại diện: Ông/Bà .................................... — Chức vụ: ....................................

BÊN B (ĐƠN VỊ THỰC HIỆN): CÔNG TY TNHH MAINTECH VIETNAM
- Địa chỉ: 25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Mã số thuế: 3702888448 — Điện thoại: +84 918 458 399 — Email: maintechvietnam@gmail.com
- Người đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc

Hai bên thống nhất ký kết hợp đồng với các điều khoản chi tiết sau:

ĐIỀU 1. NỘI DUNG & PHẠM VI CÔNG VIỆC
1.1. Bên B thực hiện khảo sát, sửa chữa, lắp đặt, tích hợp hệ thống và/hoặc cung cấp phụ tùng thay thế cho thiết bị của Bên A theo đúng chủng loại, số lượng và tiêu chuẩn kỹ thuật nêu tại Phụ lục / Báo giá đính kèm.
1.2. Địa điểm thực hiện: ....................................................................................

ĐIỀU 2. TIẾN ĐỘ THỰC HIỆN & BÀN GIAO MẶT BẰNG
2.1. Thời gian thực hiện: Trong vòng ...... ngày làm việc kể từ ngày Bên B nhận được tiền tạm ứng Đợt 1 và Bên A bàn giao đầy đủ mặt bằng/thiết bị.
2.2. Trường hợp phát sinh hạng mục ngoài phạm vi ban đầu hoặc chậm bàn giao mặt bằng từ phía Bên A, tiến độ sẽ được điều chỉnh tương ứng bằng Biên bản xác nhận giữa hai bên.

ĐIỀU 3. GIÁ TRỊ HỢP ĐỒNG & ĐIỀU KIỆN THANH TOÁN
3.1. Tổng giá trị hợp đồng (đã bao gồm thuế GTGT): .................................... VNĐ (Bằng chữ: ....................................................................).
3.2. Tiến độ thanh toán bằng chuyển khoản:
   - Đợt 1 (Tạm ứng): Bên A thanh toán 30% giá trị hợp đồng (tương đương .................... VNĐ) trong vòng 05 ngày làm việc kể từ ngày ký hợp đồng.
   - Đợt 2 (Nghiệm thu & Quyết toán): Bên A thanh toán 70% giá trị còn lại trong vòng 30 ngày kể từ ngày hai bên ký Biên bản nghiệm thu bàn giao đưa vào sử dụng và Bên B xuất hóa đơn GTGT hợp lệ.

ĐIỀU 4. NGHIỆM THU & BÀN GIAO
4.1. Khi hoàn thành công việc, hai bên tiến hành chạy thử tải, kiểm tra thông số vận hành và lập Biên bản Nghiệm thu & Bàn giao Kỹ thuật.
4.2. Trường hợp Bên A đưa thiết bị vào vận hành thương mại quá 05 ngày làm việc mà không có phản hồi bằng văn bản về lỗi kỹ thuật, hạng mục được xem là đã nghiệm thu đạt yêu cầu.

ĐIỀU 5. BẢO HÀNH KỸ THUẬT & GIỚI HẠN TRÁCH NHIỆM
5.1. Thời gian bảo hành: 06 (sáu) tháng kể từ ngày ký Biên bản nghiệm thu đối với đúng hạng mục sửa chữa và phụ tùng mới do Bên B cung cấp, lắp đặt.
5.2. Các trường hợp không thuộc phạm vi bảo hành: thiết bị hư hỏng do vận hành quá tải/sai quy trình, tự ý tháo lắp bởi bên thứ ba, nguồn điện không ổn định, hao mòn tự nhiên hoặc sự kiện bất khả kháng.
5.3. Tổng mức bồi thường thiệt hại (nếu có do lỗi trực tiếp của Bên B) trong mọi trường hợp không vượt quá tổng giá trị phần dịch vụ bị lỗi của Hợp đồng này.

ĐIỀU 6. AN TOÀN LAO ĐỘNG & PCCC
6.1. Bên B đảm bảo 100% kỹ sư tại hiện trường có trang bị bảo hộ (PPE), chứng chỉ an toàn lao động và tuân thủ nội quy cảng/nhà máy của Bên A.
6.2. Bên A có trách nhiệm cách ly nguồn điện/thủy lực, cung cấp giấy phép làm việc (Work Permit) và hướng dẫn an toàn khu vực trước khi Bên B thi công.

ĐIỀU 7. PHẠT VI PHẠM & CHẤM DỨT HỢP ĐỒNG
7.1. Nếu một bên đơn phương chấm dứt hợp đồng không do lỗi của bên kia, bên vi phạm phải thanh toán toàn bộ khối lượng công việc, vật tư đã đặt hàng/thực hiện và bồi thường tối đa 8% giá trị phần hợp đồng bị vi phạm.

ĐIỀU 8. BẢO MẬT & GIẢI QUYẾT TRANH CHẤP
8.1. Hai bên bảo mật tài liệu kỹ thuật, bản vẽ và đơn giá của nhau. Mọi tranh chấp được giải quyết trước hết bằng thương lượng; nếu không thành sẽ chuyển Tòa án nhân dân có thẩm quyền giải quyết.

ĐIỀU 9. HIỆU LỰC HỢP ĐỒNG
9.1. Hợp đồng lập thành 02 (hai) bản có giá trị pháp lý ngang nhau, mỗi bên giữ 01 (một) bản và tự động thanh lý sau khi hai bên hoàn tất nghĩa vụ thanh toán và hết thời hạn bảo hành.`,
  },
  {
    code: "BM-03",
    title: "Hợp đồng Lao động Chuẩn (Bộ luật Lao động 2019)",
    partyName: "Phòng Hành chính – Nhân sự",
    notes: "Bản chuẩn đầy đủ 7 điều theo Bộ luật Lao động số 45/2019/QH14 & Nghị định 145/2020/NĐ-CP. Dùng khi ký mới hoặc tái cấu trúc nhân sự công ty.",
    contentHtml: `HỢP ĐỒNG LAO ĐỘNG

Căn cứ Bộ luật Lao động số 45/2019/QH14 ngày 20/11/2019 và các văn bản hướng dẫn thi hành;
Căn cứ nhu cầu công việc và sự tự nguyện thỏa thuận của hai bên;

Hôm nay, ngày ...... tháng ...... năm 2026, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (NGƯỜI SỬ DỤNG LAO ĐỘNG): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448
- Địa chỉ: 25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Người đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc — Quốc tịch: Việt Nam
- Điện thoại: +84 918 458 399

BÊN B (NGƯỜI LAO ĐỘNG): Ông/Bà ....................................................................
- Ngày tháng năm sinh: .../.../........ — Giới tính: ............ — Quốc tịch: Việt Nam
- Số CCCD: .................................... Ngày cấp: .../.../........ Nơi cấp: ....................................
- Địa chỉ thường trú: ....................................................................................
- Số điện thoại: .................................... — Email: ....................................

Hai bên thỏa thuận ký kết Hợp đồng lao động và cam kết thực hiện đúng các điều khoản sau:

ĐIỀU 1. THỜI HẠN VÀ CÔNG VIỆC HỢP ĐỒNG
1.1. Loại hợp đồng lao động: Xác định thời hạn 12 tháng (hoặc Không xác định thời hạn).
   - Từ ngày .../.../2026 đến hết ngày .../.../2027.
1.2. Địa điểm làm việc: Trụ sở Công ty TNHH Maintech Vietnam và các cảng biển, nhà máy, công trường khách hàng trong nước hoặc khu vực Đông Nam Á theo sự điều động của Công ty.
1.3. Chức danh chuyên môn / Vị trí: .................................... — Phòng/Bộ phận: ....................................
1.4. Công việc phải làm: Thực hiện nhiệm vụ chuyên môn theo Bản mô tả công việc, quy trình nội bộ (SOP), tuân thủ phân công của Trưởng bộ phận và cập nhật đầy đủ tiến độ/biên bản lên hệ thống quản trị Maintech Admin.

ĐIỀU 2. CHẾ ĐỘ LÀM VIỆC & NGHỈ NGƠI
2.1. Thời giờ làm việc: 08 giờ/ngày, 48 giờ/tuần (từ Thứ Hai đến Thứ Bảy). Trường hợp có sự cố khẩn cấp ngoài giờ tại cảng/nhà máy, hai bên phối hợp làm thêm giờ và được tính lương/phụ cấp làm thêm theo quy định pháp luật.
2.2. Nghỉ hàng tuần, nghỉ lễ Tết, nghỉ phép năm (12 ngày phép/năm nguyên lương đối với người làm đủ 12 tháng) theo Bộ luật Lao động 2019.
2.3. Phương tiện & bảo hộ lao động: Được Công ty cấp phát trang bị bảo hộ (PPE), dụng cụ chuyên dụng và huấn luyện an toàn lao động theo yêu cầu vị trí.

ĐIỀU 3. TIỀN LƯƠNG, PHỤ CẤP & CÁC CHẾ ĐỘ PHÚC LỢI
3.1. Mức lương cơ bản (làm căn cứ đóng BHXH): .................................... VNĐ / tháng.
3.2. Phụ cấp (nếu có): Phụ cấp ăn trưa / điện thoại / xăng xe / trách nhiệm / công tác phí / trực sự cố theo Quy chế tài chính hiện hành của Công ty.
3.3. Hình thức & kỳ hạn trả lương: Chuyển khoản ngân hàng 01 lần/tháng vào ngày 05 – 10 của tháng kế tiếp.
3.4. Chế độ nâng lương, thưởng lễ Tết, thưởng nghiệm thu dự án: Xét định kỳ hàng năm dựa trên hiệu quả công việc (KPI) và kết quả kinh doanh của Công ty.
3.5. Bảo hiểm: Công ty và Người lao động thực hiện trích đóng đầy đủ BHXH, BHYT, BHTN và thuế TNCN (nếu có) theo đúng tỷ lệ pháp luật quy định.

ĐIỀU 4. QUYỀN VÀ NGHĨA VỤ CỦA NGƯỜI LAO ĐỘNG
4.1. Hoàn thành công việc với chất lượng cao, tuân thủ tuyệt đối nội quy lao động, quy định an toàn kỹ thuật và văn hóa doanh nghiệp.
4.2. Giữ gìn, bảo quản dụng cụ, thiết bị chẩn đoán, tài liệu kỹ thuật được giao; bồi thường nếu làm mất hoặc hư hỏng do lỗi cố ý/thiếu trách nhiệm.
4.3. Ký và tuân thủ nghiêm Thỏa thuận Bảo mật Thông tin & Không cạnh tranh (NDA) đính kèm hợp đồng này.

ĐIỀU 5. QUYỀN VÀ NGHĨA VỤ CỦA NGƯỜI SỬ DỤNG LAO ĐỘNG
5.1. Đảm bảo việc làm, môi trường làm việc an toàn và thanh toán đầy đủ, đúng hạn các khoản lương thưởng đã thỏa thuận.
5.2. Có quyền điều hành, phân công công tác, đánh giá KPI, khen thưởng và xử lý kỷ luật lao động theo Nội quy Công ty và pháp luật.

ĐIỀU 6. CHẤM DỨT HỢP ĐỒNG & BÀN GIAO
6.1. Khi một bên muốn đơn phương chấm dứt hợp đồng phải báo trước bằng văn bản đúng thời hạn luật định (ít nhất 30 ngày đối với HĐ xác định thời hạn, 45 ngày đối với HĐ không xác định thời hạn).
6.2. Trước ngày nghỉ việc ít nhất 05 ngày, Bên B phải hoàn tất Biên bản bàn giao công việc, tài liệu, dụng cụ và tài khoản hệ thống.

ĐIỀU 7. ĐIỀU KHOẢN THI HÀNH
7.1. Những vấn đề chưa ghi trong hợp đồng này được áp dụng theo Nội quy lao động của Công ty và Bộ luật Lao động hiện hành.
7.2. Hợp đồng lập thành 02 (hai) bản có giá trị như nhau, mỗi bên giữ 01 (một) bản.`,
  },
  {
    code: "BM-04",
    title: "Thỏa thuận Bảo mật & Không cạnh tranh (NDA)",
    partyName: "Phòng Hành chính – Nhân sự",
    notes: "Bản chuẩn đầy đủ 7 điều ký kèm Hợp đồng lao động để bảo vệ tệp khách hàng, đơn giá thầu và bí quyết kỹ thuật của Maintech.",
    contentHtml: `THỎA THUẬN BẢO MẬT THÔNG TIN & KHÔNG CẠNH TRANH (NDA)

Căn cứ Bộ luật Dân sự 2015 và Bộ luật Lao động 2019 (Điều 21 về bảo vệ bí mật kinh doanh, bí mật công nghệ);

Hôm nay, ngày ...... tháng ...... năm 2026, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (CÔNG TY): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448 — Đại diện: Ông Nguyễn Đình Thanh (Tổng Giám đốc)
- Địa chỉ: 25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương

BÊN B (NHÂN SỰ): Ông/Bà ....................................................................
- Chức vụ / Phòng ban: .................................... — Số CCCD: ....................................

Hai bên thống nhất ký kết Thỏa thuận này như một phụ lục không tách rời của Hợp đồng lao động:

ĐIỀU 1. ĐỊNH NGHĨA THÔNG TIN BẢO MẬT
Thông tin bảo mật bao gồm nhưng không giới hạn ở:
1.1. Danh sách khách hàng, thông tin người liên hệ, lịch sử bảo trì thiết bị, bảng giá, hồ sơ dự thầu, hợp đồng kinh tế và chính sách chiết khấu của Công ty.
1.2. Tài liệu kỹ thuật, bản vẽ, sơ đồ mạch điện/thủy lực, chương trình PLC, phần mềm chẩn đoán, quy trình bảo trì nội bộ (SOP) và báo cáo kỹ thuật.
1.3. Dữ liệu tài chính, doanh thu, chi phí, công nợ, tài khoản đăng nhập hệ thống Maintech Admin và kho lưu trữ NAS/S3.

ĐIỀU 2. PHẠM VI KHÔNG ÁP DỤNG
Nghĩa vụ bảo mật không áp dụng đối với thông tin đã được công bố rộng rãi công khai không do lỗi vi phạm của Bên B, hoặc thông tin buộc phải cung cấp theo yêu cầu bằng văn bản của cơ quan nhà nước có thẩm quyền.

ĐIỀU 3. NGHĨA VỤ BẢO MẬT CỦA BÊN B
3.1. Chỉ sử dụng Thông tin bảo mật cho mục đích thực hiện công việc được Công ty giao.
3.2. Tuyệt đối không sao chép ra thiết bị cá nhân, không chụp ảnh/gửi ra ngoài hoặc tiết lộ cho bất kỳ bên thứ ba nào dưới mọi hình thức.
3.3. Nghĩa vụ bảo mật có hiệu lực trong suốt thời gian làm việc và tiếp tục duy trì tối thiểu 24 (hai mươi bốn) tháng sau khi chấm dứt Hợp đồng lao động.

ĐIỀU 4. CAM KẾT KHÔNG XUNG ĐỘT LỢI ÍCH & KHÔNG LÔI KÉO
4.1. Trong thời gian làm việc tại Công ty, Bên B không được tự ý nhận dịch vụ sửa chữa/cung cấp phụ tùng riêng cho khách hàng của Công ty hoặc hợp tác với đối thủ cạnh tranh trực tiếp.
4.2. Trong vòng 12 tháng sau khi nghỉ việc, Bên B cam kết không sử dụng thông tin mật của Công ty để lôi kéo khách hàng hiện hữu hoặc lôi kéo nhân sự khác của Công ty nghỉ việc.

ĐIỀU 5. BÀN GIAO TÀI SẢN & DỮ LIỆU KHI NGHỈ VIỆC
Ngay khi chấm dứt hợp đồng lao động, Bên B có nghĩa vụ bàn giao toàn bộ tài liệu giấy, file mềm, thiết bị, dụng cụ và xóa toàn bộ dữ liệu mật của Công ty lưu trên thiết bị cá nhân (nếu có).

ĐIỀU 6. CHẾ TÀI & BỒI THƯỜNG THIỆT HẠI
Nếu Bên B vi phạm bất kỳ cam kết nào tại Thỏa thuận này gây thiệt hại về tài chính hoặc uy tín cho Công ty, Bên B phải bồi thường toàn bộ thiệt hại thực tế phát sinh và chịu trách nhiệm trước pháp luật.

ĐIỀU 7. HIỆU LỰC THI HÀNH
Thỏa thuận lập thành 02 (hai) bản có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản và có hiệu lực kể từ ngày ký.`,
  },
  {
    code: "BM-05",
    title: "Biên bản Nghiệm thu & Bàn giao Kỹ thuật",
    partyName: "Phòng Kỹ thuật",
    notes: "Biên bản hiện trường chuẩn để kỹ sư ký xác nhận với khách hàng sau bảo trì/sửa chữa, làm căn cứ pháp lý xuất hóa đơn VAT.",
    contentHtml: `BIÊN BẢN NGHIỆM THU & BÀN GIAO KỸ THUẬT

Căn cứ Hợp đồng / Đơn đặt hàng số: .................................... ngày .../.../2026;
Hôm nay, hồi ...... giờ ...... ngày ...... tháng ...... năm 2026, tại hiện trường: ....................................................................

I. THÀNH PHẦN THAM GIA NGHIỆM THU
1. ĐẠI DIỆN BÊN A (KHÁCH HÀNG): ....................................................................
   - Ông/Bà: .................................... — Chức vụ: .................................... — SĐT: ....................
2. ĐẠI DIỆN BÊN B (CÔNG TY TNHH MAINTECH VIETNAM):
   - Kỹ sư phụ trách: .................................... — Chức vụ: ....................................
   - Kỹ sư phối hợp: .................................... — Hotline 24/7: +84 918 458 399

II. THÔNG TIN THIẾT BỊ / DÂY CHUYỀN
- Tên thiết bị & Hãng sản xuất: ....................................................................
- Model / Số Serial: .................................... — Số giờ máy (Hour Meter): ....................
- Vị trí lắp đặt / Khu vực: ....................................................................

III. CHECKLIST HẠNG MỤC ĐÃ THỰC HIỆN & KIỂM TRA
1. Hệ thống cơ khí, kết cấu, cáp/xích, phanh, bôi trơn:      [ ] Đạt   [ ] Cần theo dõi
2. Hệ thống thủy lực, bơm, van, áp suất, độ kín dầu:         [ ] Đạt   [ ] Cần theo dõi
3. Hệ thống điện động lực, tủ điện, PLC, cảm biến an toàn:   [ ] Đạt   [ ] Cần theo dõi
4. Chạy thử không tải & có tải, kiểm tra rung/nhiệt/tiếng ồn: [ ] Đạt   [ ] Cần theo dõi
5. Vệ sinh khu vực làm việc & thu dọn vật tư cũ sau thi công: [ ] Đạt

IV. DANH MỤC PHỤ TÙNG / VẬT TƯ ĐÃ THAY THẾ (NẾU CÓ)
1. ............................................................ — SL: ...... — Tình trạng: Mới 100%
2. ............................................................ — SL: ...... — Tình trạng: Mới 100%
3. ............................................................ — SL: ...... — Tình trạng: Mới 100%

V. KẾT LUẬN & KHUYẾN NGHỊ KỸ THUẬT
- Tình trạng thiết bị khi bàn giao: [ ] Hoạt động ổn định, đạt chuẩn an toàn, đủ điều kiện đưa vào vận hành.
- Khuyến nghị vật tư cần chuẩn bị/thay thế cho kỳ bảo trì tiếp theo:
  ....................................................................................................
  ....................................................................................................

Biên bản kết thúc lúc ...... giờ ...... cùng ngày, được lập thành 02 (hai) bản có giá trị pháp lý ngang nhau, là căn cứ để Bên B xuất hóa đơn GTGT và Bên A thanh toán theo hợp đồng.`,
  },
  {
    code: "BM-06",
    title: "Quyết định Bổ nhiệm / Phân công Nhiệm vụ",
    partyName: "Ban Giám đốc",
    notes: "Bản chuẩn 5 điều theo Luật Doanh nghiệp 2020 dùng khi bổ nhiệm trưởng bộ phận, phân công quyền hạn và tái cấu trúc nhân sự.",
    contentHtml: `QUYẾT ĐỊNH
V/v: Bổ nhiệm chức vụ / Phân công nhiệm vụ nhân sự

TỔNG GIÁM ĐỐC CÔNG TY TNHH MAINTECH VIETNAM

- Căn cứ Luật Doanh nghiệp số 59/2020/QH14 ngày 17/06/2020;
- Căn cứ Điều lệ tổ chức và hoạt động của Công ty TNHH Maintech Vietnam (MST: 3702888448);
- Căn cứ yêu cầu tái cấu trúc, kiện toàn bộ máy tổ chức và năng lực thực tế của cán bộ nhân viên;

QUYẾT ĐỊNH:

ĐIỀU 1. Bổ nhiệm / Phân công Ông (Bà): ....................................................................
- Sinh ngày: .../.../........ — Số CCCD: ....................................
- Giữ chức vụ / Đảm nhận vị trí: ....................................................................
- Thuộc Phòng / Bộ phận: ....................................................................
- Thời gian hiệu lực: Kể từ ngày ...... tháng ...... năm 2026 cho đến khi có Quyết định mới thay thế.

ĐIỀU 2. Quyền hạn và Trách nhiệm chính
2.1. Chịu trách nhiệm trực tiếp trước Tổng Giám đốc về toàn bộ kế hoạch, tiến độ, chất lượng công việc và kỷ luật của bộ phận/hạng mục được giao phụ trách.
2.2. Trực tiếp quản lý, cập nhật đầy đủ và chính xác dữ liệu phát sinh thuộc phạm vi phòng ban lên hệ thống quản trị Maintech Admin đúng thời hạn quy định.
2.3. Được quyền đề xuất phương án kỹ thuật, nhân sự, vật tư và báo cáo định kỳ hàng tuần/hàng tháng cho Ban Giám đốc.

ĐIỀU 3. Chế độ tiền lương và phụ cấp
Ông (Bà) có tên tại Điều 1 được hưởng mức lương, phụ cấp chức vụ/trách nhiệm và chế độ thưởng theo Quy chế tiền lương hiện hành của Công ty TNHH Maintech Vietnam.

ĐIỀU 4. Trách nhiệm bàn giao và phối hợp
Các phòng ban liên quan có trách nhiệm bàn giao hồ sơ, tài liệu, công cụ và phối hợp tạo điều kiện để Ông (Bà) hoàn thành tốt nhiệm vụ được giao.

ĐIỀU 5. Hiệu lực thi hành
Quyết định này có hiệu lực kể từ ngày ký. Phòng Hành chính – Nhân sự, Phòng Kế toán, các bộ phận liên quan và Ông (Bà) có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này.

Nơi nhận:
- Như Điều 5 (để thực hiện);
- Lưu: Hồ sơ nhân sự & Kho lưu trữ điện tử Maintech Admin.`,
  },
  {
    code: "BM-07",
    title: "Hợp đồng Nguyên tắc Cộng tác viên Kỹ thuật (Theo Dự án)",
    partyName: "Phòng Hành chính – Nhân sự & Phòng Kỹ thuật",
    notes: "Dành cho đội kỹ thuật viên Tầng 2 (cộng tác theo dự án/ngày công): chốt sẵn đơn giá, phụ cấp hiện trường, an toàn lao động và cam kết không kéo khách.",
    contentHtml: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập – Tự do – Hạnh phúc
--------------------------------------------------

HỢP ĐỒNG NGUYÊN TẮC CỘNG TÁC VIÊN KỸ THUẬT
(Số: ....../2026/HĐCTV-MT)

- Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;
- Căn cứ nhu cầu triển khai các dự án bảo trì, sửa chữa, lắp đặt thiết bị cảng biển và công nghiệp của Công ty TNHH Maintech Vietnam;
- Căn cứ năng lực chuyên môn và sự tự nguyện thỏa thuận của hai bên;

Hôm nay, ngày ...... tháng ...... năm 2026, tại Bình Dương, chúng tôi gồm:

BÊN A (BÊN GIAO VIỆC): CÔNG TY TNHH MAINTECH VIETNAM
- Địa chỉ: TP. Thuận An, Tỉnh Bình Dương, Việt Nam
- Mã số thuế: 3702888448 — Điện thoại: 0918 458 399
- Đại diện theo pháp luật: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc

BÊN B (CỘNG TÁC VIÊN KỸ THUẬT):
- Họ và tên: ........................................................................................
- Sinh ngày: .../.../........ — Số CCCD: .................................... cấp ngày: .../.../........
- Địa chỉ thường trú: ..............................................................................
- Điện thoại: .................................... — Số tài khoản ngân hàng: .................................... (Ngân hàng: ...........................)
- Chuyên môn chính: [ ] Cơ khí / Thủy lực   [ ] Điện / PLC   [ ] Lắp đặt / Bảo trì cẩu cảng   [ ] Khác: .....................

Hai bên thống nhất ký kết Hợp đồng Nguyên tắc Cộng tác viên Kỹ thuật với các điều khoản sau:

ĐIỀU 1. PHẠM VI HỢP TÁC VÀ CƠ CHẾ ĐIỀU ĐỘNG
1.1. Bên B đồng ý tham gia thực hiện các hạng mục khảo sát, bảo trì, sửa chữa, đại tu, lắp đặt thiết bị cảng biển và thiết bị công nghiệp theo từng Phiếu giao việc / Lệnh điều động dự án của Bên A.
1.2. Trước mỗi dự án tối thiểu 24–48 giờ (trừ sự cố khẩn cấp), Bên A thông báo thời gian, địa điểm, phạm vi kỹ thuật và dự kiến số ngày công. Bên B xác nhận tham gia và tuân thủ tuyệt đối lịch trình đã cam kết.
1.3. Bên A ưu tiên điều động Bên B tham gia các dự án lớn và xem xét đề xuất chuyển đổi sang Hợp đồng Lao động chính thức (Đội Cốt Cán — Tầng 1, hưởng lương cứng hàng tháng) nếu Bên B đáp ứng tốt chất lượng, kỷ luật và thái độ trong 03–06 tháng hợp tác.

ĐIỀU 2. ĐƠN GIÁ NGÀY CÔNG, PHỤ CẤP VÀ THƯỞNG DỰ ÁN
2.1. Đơn giá ngày công chuẩn (08 giờ làm việc/ngày): .................................... VNĐ/ngày (Bằng chữ: ....................................).
2.2. Hệ số làm thêm giờ (khi có xác nhận của Kỹ sư trưởng / Chỉ huy trưởng công trình):
  - Tăng ca ngày thường: 150% đơn giá giờ chuẩn.
  - Làm việc ngày Chủ nhật: 200% đơn giá giờ chuẩn; Ngày Lễ/Tết: 300% đơn giá giờ chuẩn.
2.3. Phụ cấp hiện trường / Công tác phí (khi đi cảng xa hoặc lưu trú qua đêm):
  - Chi phí ăn ở, đi lại: Bên A chi trả thực tế theo định mức công ty hoặc khoán .................... VNĐ/ngày.
2.4. Thưởng tiến độ / chất lượng: Đối với các dự án hoàn thành vượt tiến độ, không phát sinh lỗi kỹ thuật và được khách hàng đánh giá tốt, Bên B được xét thưởng thêm theo Quy chế Thưởng Dự án của Bên A.

ĐIỀU 3. NGHIỆM THU VÀ THANH TOÁN
3.1. Căn cứ thanh toán: Bảng chấm công thực tế tại công trình có xác nhận của Kỹ sư trưởng / Quản lý dự án và Biên bản Nghiệm thu kỹ thuật (BM-05) đã ký với khách hàng.
3.2. Thời hạn thanh toán: Bên A thanh toán 100% thù lao dự án cho Bên B trong vòng 05–07 ngày làm việc kể từ ngày hoàn thành hạng mục được giao (hoặc theo chu kỳ đối soát ngày 05 và ngày 20 hàng tháng) bằng hình thức chuyển khoản.
3.3. Thuế TNCN: Các khoản khấu trừ thuế thu nhập cá nhân (nếu thuộc diện phải khấu trừ theo luật thuế hiện hành) được thực hiện theo đúng quy định của Nhà nước.

ĐIỀU 4. KỶ LUẬT HIỆN TRƯỜNG VÀ AN TOÀN LAO ĐỘNG
4.1. Bên B bắt buộc mặc đồng phục/bảo hộ lao động đầy đủ (mũ, giày, áo phản quang, dây đai an toàn khi làm việc trên cao), tuân thủ tuyệt đối nội quy ra vào cảng biển và nhà máy của khách hàng.
4.2. Tuyệt đối không sử dụng rượu bia, chất kích thích trong giờ làm việc; bảo quản cẩn thận dụng cụ, thiết bị chẩn đoán và vật tư do Bên A cấp phát.
4.3. Trường hợp Bên B tự ý bỏ dở công việc khi chưa có sự đồng ý của Chỉ huy trưởng gây ảnh hưởng tiến độ hợp đồng với khách hàng, Bên B chịu trách nhiệm bồi thường thiệt hại tương ứng phát sinh.

ĐIỀU 5. BẢO MẬT THÔNG TIN VÀ CAM KẾT KHÔNG LÔI KÉO KHÁCH HÀNG
5.1. Bên B cam kết bảo mật tuyệt đối mọi thông tin về khách hàng, đơn giá hợp đồng, nguồn cung ứng phụ tùng, tài liệu kỹ thuật và quy trình của Bên A.
5.2. Trong thời gian hợp tác và trong vòng 12 (mười hai) tháng sau khi kết thúc dự án cuối cùng, Bên B cam kết KHÔNG tự ý liên hệ, chào giá hoặc nhận thực hiện dịch vụ kỹ thuật trực tiếp cho các khách hàng/cảng/nhà máy mà Bên B tiếp cận thông qua dự án của Bên A. Vi phạm điều khoản này sẽ chấm dứt hợp tác ngay lập tức và bồi thường thiệt hại theo quy định pháp luật.

ĐIỀU 6. THỜI HẠN VÀ CHẤM DỨT HỢP ĐỒNG
6.1. Hợp đồng nguyên tắc này có hiệu lực 12 (mười hai) tháng kể từ ngày ký và tự động gia hạn từng năm nếu không bên nào có thông báo chấm dứt trước 15 ngày.
6.2. Hợp đồng được lập thành 02 (hai) bản có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản.`,
  },
  {
    code: "BM-08",
    title: "Quy chế Lương – Phụ cấp – Thưởng Dự án Chuẩn (Mô hình 3P)",
    partyName: "Ban Giám đốc & Phòng Hành chính – Nhân sự",
    notes: "Ban hành chính thức để minh bạch hóa thu nhập cho đội nhân sự cốt cán (lương cứng ngày 05 + phụ cấp hiện trường + thưởng 15–20% từ Tiền dư hợp đồng).",
    contentHtml: `CÔNG TY TNHH MAINTECH VIETNAM
Số: 01/2026/QC-MT — Bình Dương, ngày ...... tháng ...... năm 2026

QUY CHẾ TRẢ LƯƠNG, PHỤ CẤP VÀ THƯỞNG HIỆU QUẢ DỰ ÁN
(Áp dụng thống nhất cho toàn thể Ban Giám đốc, Kỹ sư cốt cán và Cộng tác viên)

CHƯƠNG I. MỤC ĐÍCH VÀ PHÂN TẦNG NHÂN SỰ

Điều 1. Mục đích ban hành
Quy chế này thay thế hình thức chia thưởng tự phát trước đây bằng cơ chế thu nhập 3 phần (Lương cứng ổn định + Phụ cấp hiện trường + Thưởng minh bạch theo lợi nhuận dự án), nhằm đảm bảo:
1. Nhân sự cốt cán có thu nhập cố định hàng tháng ổn định, an tâm gắn bó lâu dài;
2. Doanh nghiệp kiểm soát chặt chi phí cố định, đủ năng lực ký kết và triển khai đồng thời nhiều hợp đồng lớn;
3. Người làm tốt, chịu trách nhiệm cao và mang lại hiệu quả thực tế nhận thưởng xứng đáng, công bằng.

Điều 2. Phân tầng nhân sự kỹ thuật
1. Tầng 1 — Đội Nhân sự Cốt Cán (Ký HĐLĐ chính thức BM-03 & NDA BM-04):
   - Gồm Kỹ sư trưởng, Chuyên gia Thủy lực, Kỹ sư Điện/PLC, Kỹ thuật viên chính và nhân sự văn phòng/kế toán chủ chốt.
   - Hưởng đầy đủ: Lương cứng hàng tháng + Phụ cấp + Thưởng Dự án + BHXH/Phúc lợi.
2. Tầng 2 — Đội Cộng tác viên Kỹ thuật (Ký HĐ Nguyên tắc BM-07):
   - Hưởng thù lao theo ngày công / hạng mục dự án + phụ cấp hiện trường + thưởng tiến độ.
   - Được ưu tiên xét nâng bậc lên Tầng 1 định kỳ 06 tháng/lần căn cứ năng lực, kỷ luật và nhu cầu hợp đồng của Công ty.

CHƯƠNG II. CƠ CẤU THU NHẬP 3 PHẦN (ĐỘI CỐT CÁN — TẦNG 1)

Điều 3. Phần 1 — Lương cơ bản cố định (Trả đúng ngày 05 hàng tháng)
1. Mức lương cơ bản được thỏa thuận cụ thể trong Hợp đồng Lao động (BM-03) dựa trên vị trí, tay nghề, thâm niên và chứng chỉ hãng (Kalmar, Gottwald, Bromma, Krones, Hänel...).
2. Quỹ lương cố định được hệ thống Maintech Admin tự động tổng hợp vào ngày 01 hàng tháng và Công ty cam kết chi trả đúng hạn vào ngày 05 hàng tháng (nếu trùng ngày nghỉ sẽ trả vào ngày làm việc liền trước).

Điều 4. Phần 2 — Phụ cấp trách nhiệm, chứng chỉ và công tác phí hiện trường
1. Phụ cấp trách nhiệm / quản lý đội nhóm: .................... VNĐ/tháng (theo Quyết định bổ nhiệm BM-06).
2. Phụ cấp hiện trường (đi bảo trì/sửa chữa tại cảng biển, nhà máy ngoài trụ sở): .................... VNĐ/ngày công thực tế.
3. Công tác phí lưu trú qua đêm / đi tỉnh / đi công tác nước ngoài (Campuchia, Đông Nam Á): Công ty thanh toán chi phí đi lại, khách sạn và phụ cấp ăn uống theo định mức dự án.

Điều 5. Phần 3 — Thưởng Hiệu quả Dự án (Trích từ Tiền dư Hợp đồng)
1. Nguyên tắc tính Tiền dư Hợp đồng:
   Tiền dư Hợp đồng = Giá trị Hợp đồng thực thu (chưa VAT) − Tổng chi phí trực tiếp thực tế của Hợp đồng (linh kiện/phụ tùng, vận chuyển/hải quan, thuê cẩu/thiết bị, chi phí CTV, công tác phí, chi phí phát sinh thi công).
2. Tỷ lệ phân bổ Tiền dư Hợp đồng chuẩn của Công ty (theo dõi trên bảng Dự toán & Lãi/Lỗ của Ban Giám đốc):
   - 40% đưa về Quỹ Lương cứng & Chi phí vận hành công ty (nuôi bộ máy ổn định);
   - 20% trích lập **Quỹ Thưởng Dự án** chi trực tiếp cho đội ngũ thực hiện hợp đồng;
   - 20% đưa vào Quỹ Dự phòng & Xoay vòng vốn vật tư dự án;
   - 20% Lợi nhuận giữ lại phát triển Công ty & Ban Giám đốc.
3. Cách chia Quỹ Thưởng Dự án (20% Tiền dư) cho nhân sự tham gia:
   - Kỹ sư chủ trì / Chỉ huy kỹ thuật dự án: hệ số 1.5 – 2.0;
   - Kỹ sư / Kỹ thuật viên chính trực tiếp thi công: hệ số 1.0 – 1.3;
   - Kỹ thuật viên phụ / Hỗ trợ hậu cần – vật tư: hệ số 0.6 – 0.9;
   - Nhân sự kinh doanh / kết nối mang hợp đồng về (nếu có): trích thưởng riêng theo chính sách hoa hồng kinh doanh.
4. Thời điểm chi thưởng dự án: Chi trả trong vòng 07 ngày làm việc sau khi dự án hoàn tất Biên bản nghiệm thu (BM-05) và khách hàng thanh toán đầy đủ giá trị hợp đồng.

CHƯƠNG III. CHẾ ĐỘ XÉT TĂNG LƯƠNG, THƯỞNG CUỐI NĂM VÀ HIỆU LỰC

Điều 6. Thưởng cuối năm & Xét nâng bậc lương
1. Nhân sự Tầng 1 làm việc đủ 12 tháng được hưởng Thưởng tháng lương thứ 13 (tùy theo kết quả kinh doanh năm) và xét điều chỉnh tăng lương định kỳ mỗi năm 01 lần dựa trên năng suất, chứng chỉ mới đạt được và kỷ luật.
2. Mọi trường hợp làm việc thiếu trách nhiệm gây sự cố lặp lại, không lập Biên bản nghiệm thu hoặc vi phạm an toàn lao động sẽ bị trừ từ 20% đến 100% khoản thưởng của dự án đó.

Điều 7. Hiệu lực thi hành
Quy chế này có hiệu lực từ ngày ký. Toàn thể nhân sự Công ty TNHH Maintech Vietnam có trách nhiệm nắm rõ và thực hiện nghiêm túc.

TỔNG GIÁM ĐỐC
(Ký, ghi rõ họ tên và đóng dấu)
Nguyễn Đình Thanh`,
  },
  {
    code: "BM-09",
    title: "Hợp đồng Giao khoán / Thuê Nhân công Thời vụ theo Đợt & Dự án",
    partyName: "Nhân sự Thời vụ / Cộng tác viên Kỹ thuật (Theo đợt)",
    notes: "Mẫu chuẩn Bộ luật Dân sự 2015 dùng để thuê nhân công/kỹ sư thời vụ theo từng công trình/đợt bảo trì cụ thể. Khi thuê tiếp các đợt sau, toàn bộ lịch sử hợp đồng của nhân sự này sẽ được lưu tập trung tại mục Nhân sự & Giấy tờ.",
    contentHtml: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập – Tự do – Hạnh phúc
----------------------------------------

HỢP ĐỒNG GIAO KHOÁN CÔNG VIỆC / THUÊ NHÂN CÔNG THỜI VỤ
(Áp dụng theo từng đợt / dự án ngắn hạn — Bộ luật Dân sự 2015)

Số hợp đồng: ............/2026/HĐGK-MT

- Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;
- Căn cứ Luật Thuế Thu nhập cá nhân và Thông tư 111/2013/TT-BTC;
- Căn cứ nhu cầu nhân lực thực tế triển khai công trình / đợt bảo trì của Công ty TNHH Maintech Vietnam;

Hôm nay, ngày ...... tháng ...... năm 2026, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (BÊN GIAO KHOÁN): CÔNG TY TNHH MAINTECH VIETNAM
- Địa chỉ trụ sở: 25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Mã số thuế: 3702888448 — Điện thoại: +84 918 458 399 — Email: maintechvietnam@gmail.com
- Đại diện theo pháp luật: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc

BÊN B (BÊN NHẬN KHOÁN / NHÂN SỰ THỜI VỤ):
- Họ và tên: ........................................................................................
- Sinh ngày: ....../....../.......... — Số CCCD: .................................... Nơi cấp: Cục CSQLHC về TTXH
- Địa chỉ thường trú: ..............................................................................
- Điện thoại: .................................... — Email: ....................................
- Tài khoản ngân hàng nhận thù lao: .................................... tại Ngân hàng: ....................................
- Vị trí / Tay nghề đảm nhận: ....................................................................

Hai bên thống nhất ký kết Hợp đồng Giao khoán Công việc / Thời vụ theo đợt với các điều khoản sau:

ĐIỀU 1. NỘI DUNG CÔNG VIỆC, ĐỊA ĐIỂM & THỜI GIAN ĐỢT LÀM VIỆC
1.1. Tên dự án / Công trình / Đợt bảo trì: ....................................................................
1.2. Địa điểm thực hiện: ....................................................................................
1.3. Nội dung công việc giao khoán: Hỗ trợ thi công, kiểm tra, sửa chữa, bảo trì thiết bị cảng biển / thiết bị công nghiệp theo phân công trực tiếp của Chỉ huy trưởng công trình Bên A.
1.4. Thời gian thực hiện đợt này: Từ ngày ....../....../2026 đến hết ngày ....../....../2026 (Tổng dự kiến: ...... ngày công).
1.5. Hợp đồng này tự động chấm dứt khi hết thời hạn đợt làm việc hoặc khi hoàn thành nghiệm thu hạng mục giao khoán. Nếu hai bên có nhu cầu hợp tác ở các dự án/đợt tiếp theo sẽ ký Hợp đồng giao khoán đợt mới (và được lưu nối tiếp trong Lịch sử hợp tác của Bên B).

ĐIỀU 2. THÙ LAO KHOÁN VIỆC, PHỤ CẤP & THANH TOÁN
2.1. Hình thức tính thù lao (chọn 1):
   [ ] Theo ngày công thực tế (08 giờ/ngày): .................................... VNĐ/ngày.
   [ ] Khoán trọn gói đợt công trình: .................................... VNĐ (Bằng chữ: ....................................).
2.2. Tăng ca / Làm thêm giờ (khi có xác nhận của Chỉ huy trưởng):
   - Ngày thường: 150% đơn giá giờ; Chủ nhật: 200%; Ngày Lễ/Tết: 300%.
2.3. Phụ cấp hiện trường / Ăn ở / Đi lại (nếu đi công trình xa): .................................... VNĐ/ngày (hoặc Bên A bố trí trực tiếp).
2.4. Thời hạn & Phương thức thanh toán: Bên A thanh toán 100% thù lao cho Bên B bằng chuyển khoản ngân hàng (hoặc tiền mặt có ký nhận) trong vòng 05 ngày làm việc kể từ khi kết thúc đợt và có Bảng chấm công / Biên bản nghiệm thu xác nhận.
2.5. Nghĩa vụ thuế TNCN: Đối với tổng chi trả từ 2.000.000 VNĐ/lần trở lên, Bên A thực hiện khấu trừ 10% thuế TNCN theo Thông tư 111/2013/TT-BTC (trừ trường hợp Bên B đủ điều kiện và nộp Bản cam kết mẫu 08/CK-TNCN hợp lệ).

ĐIỀU 3. AN TOÀN LAO ĐỘNG, KỶ LUẬT & BẢO MẬT
3.1. Bên B cam kết tuân thủ tuyệt đối nội quy an toàn lao động (PCCC, mũ, giày bảo hộ, dây an toàn trên cao), quy định ra vào cảng/nhà máy của khách hàng và không sử dụng rượu bia trong giờ làm việc.
3.2. Bên B có trách nhiệm bảo quản dụng cụ, thiết bị được giao và giữ bí mật tuyệt đối thông tin khách hàng, đơn giá, quy trình kỹ thuật của Bên A; không tự ý tiếp cận chào giá trực tiếp cho khách hàng của Bên A.

ĐIỀU 4. ĐIỀU KHOẢN CHUNG
4.1. Hợp đồng này là Hợp đồng dân sự giao khoán công việc theo đợt, không phát sinh quan hệ lao động thường xuyên hay nghĩa vụ đóng BHXH bắt buộc.
4.2. Hợp đồng lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản và có hiệu lực từ ngày ký.

        ĐẠI DIỆN BÊN A                                    BÊN B (NGƯỜI NHẬN KHOÁN)
  CÔNG TY TNHH MAINTECH VIETNAM                             (Ký và ghi rõ họ tên)
      (Ký, ghi rõ họ tên, đóng dấu)



        NGUYỄN ĐÌNH THANH                             ....................................
          Tổng Giám đốc`,
  },
];
