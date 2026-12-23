# Giáo trình ôn Toán: từ đếm số tới Giải tích, Xác suất – Thống kê, Đại số tuyến tính

Dành cho người tự ôn, kể cả người bắt đầu từ con số 0. Lộ trình đi từ mức trẻ 5 tuổi (đếm đồ vật) tới mức đại học năm 2–3 (giải tích nhiều biến, kiểm định thống kê, SVD).

Phần lớn chủ đề có bốn phần, và cuối mỗi chặng có một phần tự kiểm tra chung:
- **Hiểu nôm na**: ý chính, nói bằng lời thường trước khi dùng ký hiệu.
- **Ví dụ**: bài có lời giải từng bước. Đây là dẫn chứng cho ý chính.
- **Lỗi hay gặp**: chỗ người học hay sai và vì sao sai.
- **Tự kiểm tra**: tự làm trước, rồi mới mở đáp án.

Công thức viết theo kiểu LaTeX (`$...$`). VS Code (Markdown Preview) và GitHub đều hiện thành công thức, kể cả trong phần đáp án ẩn.

## 1. Lộ trình

| Chặng | Tương đương | Nội dung chính | Tệp |
|---|---|---|---|
| 0 | Mẫu giáo, 5–6 tuổi | Đếm, so sánh nhiều ít, gộp và bớt, hình, quy luật | [01-nen-tang.md](01-nen-tang.md) |
| 1 | Lớp 1–3 | Giá trị theo hàng, cộng trừ có nhớ, nhân chia, đo lường, phân số đầu tiên | [01-nen-tang.md](01-nen-tang.md) |
| 2 | Lớp 4–5 | Phân số, số thập phân, phần trăm, tỉ số, diện tích, trung bình cộng | [01-nen-tang.md](01-nen-tang.md) |
| 3 | Lớp 6–7 | Số nguyên, ước và bội, lũy thừa, biểu thức, phương trình bậc nhất (chương trình 2018 học ở lớp 8), thống kê mô tả, xác suất thực nghiệm | [02-trung-hoc.md](02-trung-hoc.md) |
| 4 | Lớp 8–9 | Hằng đẳng thức, căn bậc hai, hàm bậc nhất, hệ phương trình, phương trình bậc hai, Pythagore, xác suất cổ điển | [02-trung-hoc.md](02-trung-hoc.md) |
| 5 | Lớp 10–12 | Hàm số, lượng giác, mũ và logarit, dãy số, giới hạn, đạo hàm, tích phân, tổ hợp, xác suất có điều kiện, vectơ | [02-trung-hoc.md](02-trung-hoc.md) |
| GT | Đại học | Giải tích 1 (một biến), 2 (nhiều biến), 3 (phương trình vi phân, giải tích thực) | [03-giai-tich.md](03-giai-tich.md) |
| XS | Đại học | Xác suất, biến ngẫu nhiên, định lý giới hạn trung tâm, thống kê suy luận, hồi quy | [04-xac-suat-thong-ke.md](04-xac-suat-thong-ke.md) |
| ĐS | Đại học | Đại số tuyến tính 1 (hệ phương trình, ma trận), 2 (không gian vectơ, trị riêng), 3 (trực giao, bình phương tối thiểu, SVD) | [05-dai-so-tuyen-tinh.md](05-dai-so-tuyen-tinh.md) |

Thứ tự học:

```text
Chặng 0 → 1 → 2 → 3 → 4 → 5
Chặng 5                           ──> Giải tích 1, Đại số tuyến tính 1, Xác suất (phần rời rạc)
Giải tích 1 + Đại số tuyến tính 1 ──> Giải tích 2 ──> Giải tích 3
Đại số tuyến tính 1               ──> Đại số tuyến tính 2 ──> Đại số tuyến tính 3
Giải tích 1 (tích phân)           ──> Xác suất (phần liên tục) ──> Thống kê
Giải tích 2 + Đại số tuyến tính 2 ──> Thống kê nâng cao (hồi quy nhiều biến, PCA)
```

- Đại số tuyến tính 1 chỉ cần chặng 4–5 (hệ phương trình, vectơ), học song song với Giải tích 1 được.
- Giải tích 2 cần cả Đại số tuyến tính 1: ma trận Jacobi, ma trận Hesse và định thức xuất hiện ở GT 11–13.
- Xác suất phần rời rạc (đếm, Bayes, phân phối nhị thức) học ngay sau chặng 5. Phần liên tục (hàm mật độ, phân phối chuẩn) cần tích phân của Giải tích 1.

### Bắt đầu từ đâu
Người lớn không cần học lại từ chặng 0. Làm phần **Tự kiểm tra** ở cuối mỗi chặng, bắt đầu từ chặng 3:
- đạt tiêu chuẩn "xong" ở mục 3 thì sang chặng sau;
- chưa đạt thì học lại chủ đề của các câu sai, rồi sau ít nhất hai ngày kiểm tra lại bằng bài **mới** cùng dạng.

## 2. Cách học có bằng chứng

| Cách | Làm thế nào | Bằng chứng |
|---|---|---|
| Tự kiểm tra (retrieval practice) | Gấp sách, tự làm lại ví dụ, tự trả lời câu hỏi. Không chỉ đọc lại. | Roediger & Karpicke (2006): sau một tuần, nhóm học bằng tự kiểm tra nhớ khoảng 61%, nhóm đọc đi đọc lại khoảng 40%, dù nhóm đọc lại tự tin hơn. |
| Ôn giãn cách (spacing) | Ôn lại với khoảng cách tăng dần. Learning Lab tự xếp lịch bằng SM-2: lần đầu sau 1 ngày, lần sau 6 ngày, rồi mỗi lần nhân với hệ số dễ của thẻ. | Cepeda và cộng sự (2006) tổng hợp hơn 300 thí nghiệm (chủ yếu về ghi nhớ từ ngữ): học rải ra nhiều buổi nhớ lâu hơn học dồn một buổi. |
| Trộn dạng bài (interleaving) | Bài tập mỗi buổi trộn chủ đề mới với chủ đề cũ, để phải tự nhận ra dùng cách nào. | Rohrer & Taylor (2007): bài tập trộn cho điểm kiểm tra sau một tuần 63%, bài tập theo khối từng dạng chỉ 20%. |
| Ví dụ mẫu trước, tự làm sau | Đọc kỹ một ví dụ có lời giải, rồi làm bài tương tự. Giỏi dần thì bớt xem ví dụ. | Sweller & Cooper (1985): người mới học đại số học nhanh hơn khi xem ví dụ có lời giải thay vì tự mò. Kalyuga và cộng sự (2003): với người đã giỏi, ví dụ mẫu chi tiết lại thừa (expertise reversal). |
| Tự giải thích | Sau mỗi bước, tự hỏi "vì sao bước này đúng?" và nói thành lời. | Chi và cộng sự (1994), nghiên cứu nhỏ với 24 học sinh lớp 8 đọc bài sinh học: nhóm được nhắc tự giải thích hiểu bài sâu hơn nhóm đọc hai lần. |
| Đồ vật → hình vẽ → ký hiệu | Chặng 0–2: dùng que tính, kẹo, hình vẽ trước, rồi mới viết số. | Bruner (1966): ba tầng biểu diễn (hành động, hình ảnh, ký hiệu). Siegler & Ramani (2008): trẻ chơi trò đi trên đường số tiến bộ rõ về cảm nhận độ lớn của số. |
| Học thạo rồi mới sang | Đạt tiêu chuẩn "xong" ở mục 3 rồi mới học chủ đề tiếp theo. | Bloom (1984): lớp học theo mastery learning hơn lớp thường khoảng 1 độ lệch chuẩn; học kèm 1–1 hơn khoảng 2 độ lệch chuẩn. Đó là ước lượng ban đầu từ các nghiên cứu nhỏ; tổng hợp sau này cho mức nhỏ hơn, ví dụ VanLehn (2011) đo học kèm 1–1 khoảng 0,79 độ lệch chuẩn. |

Dunlosky và cộng sự (2013) xem xét mười cách học phổ biến. Tự kiểm tra và ôn giãn cách được xếp **hiệu quả cao**. Đọc lại, gạch chân và tóm tắt được xếp **hiệu quả thấp**.

## 3. Một buổi học (30–45 phút)
1. **5 phút:** ôn thẻ đến hạn trong Learning Lab.
2. **10 phút:** đọc "Hiểu nôm na" và ví dụ của chủ đề mới. Che lời giải, tự làm lại ví dụ.
3. **15–20 phút:** làm bài tập trộn: chủ đề mới và hai, ba chủ đề cũ.
4. **5 phút:** viết ba dòng giải thích chủ đề hôm nay như đang dạy cho người khác.

Mỗi tuần 4–5 buổi.

**Tiêu chuẩn "xong"** (dùng cho mỗi chủ đề và mỗi chặng): làm đúng khoảng 80–90% bài kiểm tra, làm **sau ít nhất hai ngày không xem lại**, bằng bài **mới** cùng dạng: đổi số trong bài tự kiểm tra, hoặc lấy bài tập của Khan Academy, OpenStax. Làm lại đúng bài đã xem đáp án chỉ đo được trí nhớ về đáp án đó. Kiểm tra sau hai ngày đo được nhớ lâu, không chỉ nhớ tạm.

## 4. Ôn trong Learning Lab
Mỗi chặng có một hay hai gói câu hỏi trắc nghiệm (P16): câu hỏi, gợi ý, lời giải, bốn phương án, độ khó. Vào **Thư viện** cài gói, rồi ôn ở màn **Learn**; app tự xếp lịch ôn bằng SM-2 (mục 2).
- Toán phổ thông: `math-foundation-1` (chặng 0–1), `math-foundation-2` (chặng 2), `math-school-1`, `math-school-2`, `math-school-3` (chặng 3, 4, 5).
- Giải tích: `calculus-1`, `calculus-2`, `calculus-3`.
- Xác suất – Thống kê: `probability-statistics-1` (XS 1–9), `probability-statistics-2` (TK 10–16).
- Đại số tuyến tính: `linear-algebra-1` (ĐS 1–5), `linear-algebra-2` (ĐS 6–9), `linear-algebra-3` (ĐS 10–13).

Bộ lọc màn Learn có bốn nhóm cùng tên. Câu hỏi trong gói khác bài tự kiểm tra ở đây (đổi số, đổi tình huống), nên dùng được làm "bài mới cùng dạng" cho tiêu chuẩn "xong" ở mục 3. Thẻ trong app chỉ hiện văn bản thuần, không hiện công thức, nên công thức viết bằng ký tự Unicode (x², √, ∫, Σ, ≤) thay cho LaTeX.

## 5. Nguồn

Nghiên cứu về cách học:
- Bloom, B. S. (1984). The 2 sigma problem: The search for methods of group instruction as effective as one-to-one tutoring. *Educational Researcher*, 13(6), 4–16.
- Bruner, J. S. (1966). *Toward a Theory of Instruction*. Harvard University Press.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380.
- Chi, M. T. H., de Leeuw, N., Chiu, M.-H., & LaVancher, C. (1994). Eliciting self-explanations improves understanding. *Cognitive Science*, 18(3), 439–477.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The expertise reversal effect. *Educational Psychologist*, 38(1), 23–31.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science*, 17(3), 249–255.
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science*, 35(6), 481–498.
- Siegler, R. S., & Ramani, G. B. (2008). Playing linear numerical board games promotes low-income children's numerical development. *Developmental Science*, 11(5), 655–661.
- VanLehn, K. (2011). The relative effectiveness of human tutoring, intelligent tutoring systems, and other tutoring systems. *Educational Psychologist*, 46(4), 197–221.
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction*, 2(1), 59–89.

Chương trình và giáo trình (nguồn riêng của từng phần ghi ở cuối mỗi tệp):
- Bộ Giáo dục và Đào tạo (2018). *Chương trình giáo dục phổ thông môn Toán*, ban hành kèm Thông tư 32/2018/TT-BGDĐT. Chặng 1–5 bám theo chương trình này.
- Clements, D. H., & Sarama, J. (2014). *Learning and Teaching Early Math: The Learning Trajectories Approach* (2nd ed.). Routledge. Dùng cho chặng 0.
- Khan Academy (khanacademy.org): bài giảng và bài tập miễn phí từ mầm non tới đại học, có phụ đề tiếng Việt ở nhiều bài.
- MIT OpenCourseWare (ocw.mit.edu): 18.01, 18.02 (giải tích), 18.05 (xác suất thống kê), 18.06 (đại số tuyến tính), miễn phí.
