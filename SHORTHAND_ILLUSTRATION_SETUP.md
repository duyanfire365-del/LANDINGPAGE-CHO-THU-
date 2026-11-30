# Ghi tắt và chọn ảnh minh họa theo bối cảnh

Ví dụ thực tế: `171 Đại La. Tương Mai, 70m x 2t, 4m, 25tr dưới 50, Hai Bà Trưng, riêng biệt, mô hình sạch, phí khách sdt:` được đọc là **70 m² mỗi sàn, 2 tầng, mặt tiền 4 m, giá thuê 25 triệu/tháng**. Không cộng thành 140 m²; “dưới 50” chưa có đơn vị vẫn lưu kín để xác nhận, không tự đổi thành thời hạn.

- `70m` được hiểu là diện tích khi ở vị trí ghi diện tích (đứng riêng, sau DT/diện tích, hoặc trước `x 2t`). Không lấy số đo có nhãn đường/ngõ rộng, chiều cao, khoảng cách hay khoảng diện tích làm diện tích.
- `2t`, `4t`, `2,5t` là số tầng nếu không mâu thuẫn. `MT`, `mặt tiền` nhận số có/không có m.
- Số mét không nhãn sau diện tích, hoặc sau diện tích × số tầng, là ứng viên mặt tiền trong phạm vi hợp lý; giữ trích dẫn và ghi chú nhận diện. Đường rộng chỉ lấy khi có nhãn đường/ngõ, không gán bừa số mét còn lại thành đường rộng. Mâu thuẫn hoặc cấu trúc không rõ giữ chưa xác định.
- Server bổ sung trường còn thiếu của tin cũ từ nguyên văn lưu kín khi đọc danh mục (bao gồm ví dụ trên); không ghi đè trường anh đã nhập, không đổi giá/ảnh thật, không sửa archive. Không phục hồi được nếu nguồn gốc không còn lưu.

Ảnh: số nhà + tên phố, không có ngõ/ngách hoặc đường dẫn dạng `12/5`, là **gợi ý chọn minh họa mặt phố**. Chỉ thị rõ “không phải mặt phố”, “trong ngõ” hoặc bổ sung mới hơn được ưu tiên. Không đưa suy đoán này thành khẳng định đường rộng, xe ô tô vào được hay lưu lượng khách thực tế.

Nhà/mặt bằng/văn phòng có từ 4 tầng được ưu tiên nhóm minh họa tòa nhà 4 tầng trở lên. Tin ít tầng tránh ưu tiên ảnh cao tầng khi có lựa chọn khác. Kho, căn hộ/phòng thuê không tự biến thành tòa nhà cho thuê chỉ vì số tầng. Dùng metadata đã xem trực quan trên kho ảnh có sẵn (số tầng thể hiện, cảnh xe/người, nhóm ảnh cùng mặt nhà); không tạo thêm người/xe vào ảnh thật và không dùng ảnh minh họa làm chứng cứ hiện trạng. Nhãn “Ảnh minh họa — không phải ảnh thực tế” và ưu tiên ảnh thật nguồn cung cấp được giữ nguyên.

Giãn ảnh: ít nhất 50 tin xen giữa cùng ảnh gốc hoặc nhóm ảnh tương tự trong thứ tự công bố chung và từng loại. Kho thiếu ảnh đúng bối cảnh thì dùng đồ họa nội bộ theo ngành/quy mô; không nới khoảng giãn để dùng ảnh gần nhau. Có 128 kiểu đồ họa (8 bố cục × 16 bảng màu), không gọi API AI. Kho có 124 ảnh hư cấu theo ngành, gồm 16 ảnh đầu và 108 ảnh bổ sung có thẻ ngành và quy mô nhỏ (<75m²), vừa (75–149m²), lớn (≥150m²). Diện tích là nhóm minh họa tương đối, không phải ảnh đo đạc. Chỉ dùng ngoại thất khi số tầng/mặt tiền/lô góc có dữ liệu tương thích; khi chưa rõ ưu tiên nội thất/trung tính. Không lấy ghi chú riêng làm nhãn chọn ảnh. Ảnh thật người dùng cung cấp giữ nguyên. Bộ lọc tùy ý hoặc ảnh thật trùng người dùng tải lên có thể khiến khoảng cách nhìn thấy ngắn hơn thứ tự công bố.

Bộ 108 ảnh bổ sung: 18 hàng ăn, 18 cafe, 9 spa, 6 nail + 3 mi, 9 tóc, 9 văn phòng, 9 kho/xưởng, 9 nhà phố, 9 tòa nhà và 9 bán lẻ/showroom. Mỗi ảnh có ID/nguồn gốc riêng; những ngoại thất tròn góc tương tự chia sẻ visualFamily để chống lặp theo kiến trúc. Các nhóm nhỏ/vừa/lớn là tỷ lệ minh họa tương đối. Ảnh gốc tối ưu cho thẻ web; đầu ra có QR/nhãn minh họa được dựng tại máy chủ, không gọi API ảnh khi đăng tin.

Kho xưởng: ảnh có cùng dãy kệ/mái/bố cục được gom theo visualFamily, kể cả khác file hoặc quy mô. Nhóm dãy kệ 05/07/09 và ảnh warehouse-large dùng chung khoảng giãn 50 tin. Bổ sung 4 cảnh kho mặt ngoài, kho trống, xưởng gạch và khu bốc dỡ; các mặt ngoài tương tự cũng cùng family. Khi có số đo mặt tiền, ưu tiên ảnh có mặt tiền gần số đo hơn trong các ảnh hợp lệ. Ảnh người dùng cung cấp giữ nguyên. Phiên bản ảnh v6 làm mới bộ nhớ đệm sau đổi phân bổ.

Ngày 29/11/2026: bổ sung 102 ảnh cho nhóm ít tin: 30 ảnh đất và 9 ảnh cho mỗi nhóm biệt thự/liền kề, chung cư, CHDV, phòng trọ, khách sạn/nhà nghỉ, ki-ốt, dự án lớn, BĐS khác. Văn phòng/nhà nguyên căn đã có kho ảnh riêng nên được giữ lại. Đất dùng chu kỳ 30 tin (29 tin xen giữa cùng ảnh), các loại khác giữ giãn 50 tin. Khi mô tả quá đặc thù làm hết ảnh hợp lệ, vẫn dùng đồ họa đúng loại thay vì ảnh sai loại. Đất không chịu kiểm tra số tầng/mặt tiền của ngoại thất nhà; loại cảnh được cố định theo danh mục để không nhận cảnh cửa hàng/cafe từ câu mô tả mô hình phù hợp. Ảnh thật giữ nguyên.

November 30 reserve update: added 36 distinct local fictional photo illustrations
(12 yard/multiuse and 24 gap-category reserves). Outdoor sports yards and commercial
hardstands are separate pools; open yards no longer reject all stock photos.
Two-storey corner commercial shells, small warehouses, large warehouses, three-storey
corner villas, compact offices and small restaurants cover the reviewed gaps.
Explicit no-food shorthand is respected without matching the word “khách”.
The public allocator applies these pools to existing and new rent/sale listings;
provided photos and the 50-post family spacing remain intact. URLs use spacing50-v9
to retire cached diagrams. Publication does not call a paid image-generation API.
