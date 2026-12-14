# Xác suất và thống kê (đại học)

[← Lộ trình](README.md) · Phần rời rạc (XS 1–6) cần chặng 5. Phần liên tục (XS 7 trở đi) cần tích phân của [Giải tích 1](03-giai-tich.md).

Xác suất đi từ mô hình tới dữ liệu: biết đồng xu cân đối, hỏi tung 10 lần được mấy lần ngửa. Thống kê đi ngược lại, từ dữ liệu về mô hình: tung 100 lần được 60 lần ngửa, hỏi đồng xu có cân đối không.

---

## Xác suất

### XS 1. Không gian mẫu và tiên đề
**Hiểu nôm na.** Không gian mẫu $\Omega$ là tập mọi kết quả có thể; biến cố là một tập con của nó. Kolmogorov (1933) dựng cả lý thuyết xác suất trên ba tiên đề:
1. $P(A) \geq 0$;
2. $P(\Omega) = 1$;
3. với một dãy (hữu hạn hoặc vô hạn đếm được) biến cố đôi một xung khắc $A_1, A_2, \ldots$: $P\left(\bigcup A_i\right) = \sum P(A_i)$.

Kolmogorov viết hệ tiên đề theo cách khác một chút; ba tiên đề trên là cách phát biểu gọn ngày nay. Chữ "đếm được" là quan trọng: đoạn $[0, 1]$ là hợp của vô số điểm, mỗi điểm có xác suất 0 (XS 7), nhưng số điểm đó không đếm được nên không cộng như trên được.

Từ ba tiên đề suy ra mọi quy tắc khác, ví dụ $P(\bar{A}) = 1 - P(A)$ và $P(A \cup B) = P(A) + P(B) - P(A \cap B)$.

### XS 2. Đếm để tính xác suất
**Ví dụ (bài toán ngày sinh).** Một nhóm 23 người. Xác suất có ít nhất hai người trùng ngày sinh là bao nhiêu (bỏ qua năm nhuận)? Tính qua biến cố đối, "không ai trùng":

$$P(\text{không trùng}) = \frac{365}{365} \cdot \frac{364}{365} \cdots \frac{343}{365} \approx 0{,}493.$$

Vậy xác suất có người trùng khoảng 50,7%, cao hơn hẳn trực giác. Lý do: 23 người tạo ra $C_{23}^2 = 253$ cặp để so.

**Lỗi hay gặp.** Hỏi "có ít nhất một" mà tính thẳng. Thường tính qua biến cố đối nhanh hơn nhiều.

### XS 3. Xác suất có điều kiện, xác suất toàn phần, Bayes
**Hiểu nôm na.** Công thức xác suất toàn phần: chia các khả năng thành nhiều trường hợp $B_i$ rời nhau, rồi cộng lại:

$$P(A) = \sum_i P(A \mid B_i)\,P(B_i).$$

Công thức Bayes cập nhật niềm tin khi có bằng chứng mới:

$$P(B \mid A) = \frac{P(A \mid B)\,P(B)}{P(A)}.$$

Ví dụ xét nghiệm bệnh ở [chặng 5, mục 5.10](02-trung-hoc.md) là một lần dùng Bayes.

**Ví dụ (Monty Hall).** Có ba cửa, sau một cửa là ô tô. Bạn chọn cửa 1. Người dẫn chương trình biết ô tô ở đâu. Luật chơi cố định: anh ta **luôn** mở một cửa có dê trong hai cửa còn lại và **luôn** cho bạn đổi. Bạn có nên đổi?
- Nếu giữ cửa 1: thắng khi lần chọn đầu đúng, xác suất $\frac{1}{3}$.
- Nếu đổi: thắng khi lần chọn đầu sai, xác suất $\frac{2}{3}$.

Muốn tin thì chơi thử 100 lần bằng ba lá bài. Nếu người dẫn chỉ mời đổi khi bạn chọn đúng (luật khác) thì đổi sẽ luôn thua: kết quả phụ thuộc vào luật chơi.

### XS 4. Độc lập
**Hiểu nôm na.** A và B độc lập khi biết B không làm thay đổi xác suất của A: $P(A \cap B) = P(A)\,P(B)$.

**Lỗi hay gặp.**
- Ngộ nhận của con bạc (gambler's fallacy): đồng xu ra ngửa 5 lần liền thì nghĩ lần sau "chắc phải ra sấp". Các lần tung độc lập, lần thứ 6 vẫn là $\frac{1}{2}$.
- Nhầm "rời nhau" với "độc lập". Hai biến cố rời nhau, mỗi biến cố có xác suất dương, thì **không** độc lập: biết A xảy ra thì chắc chắn B không xảy ra.

### XS 5. Biến ngẫu nhiên rời rạc, kỳ vọng, phương sai
**Hiểu nôm na.** Biến ngẫu nhiên gán một con số cho mỗi kết quả. Kỳ vọng $E[X] = \sum x\,P(X = x)$ là trung bình nếu làm thí nghiệm rất nhiều lần. Phương sai $\mathrm{Var}(X) = E[X^2] - (E[X])^2$ đo độ tản. Kỳ vọng luôn cộng được: $E[X + Y] = E[X] + E[Y]$, kể cả khi X, Y không độc lập.

**Ví dụ.** Gieo một xúc xắc: $E[X] = \frac{1 + 2 + \dots + 6}{6} = 3{,}5$. $E[X^2] = \frac{91}{6}$, nên $\mathrm{Var}(X) = \frac{91}{6} - 3{,}5^2 = \frac{35}{12} \approx 2{,}92$.

**Lỗi hay gặp.** Nghĩ kỳ vọng là giá trị "hay gặp nhất". Xúc xắc không bao giờ ra 3,5.

### XS 6. Các phân phối rời rạc hay gặp
| Phân phối | Khi nào dùng | $P(X = k)$ | Kỳ vọng |
|---|---|---|---|
| Bernoulli($p$) | Một lần thử: thành công hay thất bại | $p$ nếu $k = 1$; $1 - p$ nếu $k = 0$ | $p$ |
| Nhị thức $B(n, p)$ | Số lần thành công trong $n$ lần thử độc lập | $C_n^k p^k (1 - p)^{n - k}$ | $np$ |
| Hình học | Số lần thử tới lần thành công đầu tiên | $(1 - p)^{k - 1} p$ | $\frac{1}{p}$ |
| Poisson($\lambda$) | Số sự kiện hiếm trong một khoảng (cuộc gọi mỗi giờ, lỗi mỗi trang) | $\frac{e^{-\lambda}\lambda^k}{k!}$ | $\lambda$ |

**Ví dụ.** Tỉ lệ hàng lỗi 2%, kiểm 10 sản phẩm. Xác suất không có sản phẩm lỗi nào: $0{,}98^{10} \approx 0{,}817$.

### XS 7. Biến ngẫu nhiên liên tục
**Hiểu nôm na.** Với biến liên tục, xác suất là **diện tích** dưới hàm mật độ $f$: $P(a \le X \le b) = \int_a^b f(x)\,dx$. Xác suất tại đúng một điểm bằng 0.
- **Phân phối đều** $U(a, b)$: mọi điểm trong khoảng có mật độ như nhau.
- **Phân phối mũ:** thời gian chờ, có tính "không nhớ" (đã chờ 10 phút thì thời gian chờ thêm vẫn có cùng phân phối).
- **Phân phối chuẩn** $N(\mu, \sigma^2)$: hình chuông.

**Ví dụ (quy tắc 68–95–99,7).** Với phân phối chuẩn, khoảng 68% giá trị nằm trong $\mu \pm \sigma$, 95% trong $\mu \pm 2\sigma$, 99,7% trong $\mu \pm 3\sigma$. Chiều cao nam trưởng thành (giả sử) $N(168, 6^2)$ cm: khoảng 95% nằm trong 156–180 cm.

**Lỗi hay gặp.** Đọc giá trị hàm mật độ như một xác suất. Mật độ có thể lớn hơn 1.

### XS 8. Nhiều biến: hiệp phương sai và tương quan
**Hiểu nôm na.** Hiệp phương sai $\mathrm{Cov}(X, Y) = E[(X - EX)(Y - EY)]$ và hệ số tương quan $\rho = \frac{\mathrm{Cov}(X, Y)}{\sigma_X \sigma_Y} \in [-1, 1]$ đo mức hai biến cùng tăng cùng giảm **theo đường thẳng**.

**Lỗi hay gặp.**
- Tương quan không phải nhân quả. Bán kem và số vụ đuối nước cùng tăng vào mùa hè; nguyên nhân chung là trời nóng.
- $\rho = 0$ không có nghĩa là không liên quan. Cho $X$ nhận $-1, 0, 1$ với xác suất như nhau và $Y = X^2$: $\mathrm{Cov}(X, Y) = E[X^3] - E[X]E[X^2] = 0$, nên $\rho = 0$, dù $Y$ hoàn toàn phụ thuộc $X$.

### XS 9. Luật số lớn và định lý giới hạn trung tâm
**Hiểu nôm na.**
- **Luật số lớn:** trung bình của nhiều biến độc lập, cùng phân phối, có kỳ vọng hữu hạn tiến về kỳ vọng đó. Điều kiện kỳ vọng hữu hạn không thừa: trung bình của các mẫu từ phân phối Cauchy không hội tụ.
- **Định lý giới hạn trung tâm:** tổng (hay trung bình) của nhiều biến độc lập cùng phân phối, phương sai hữu hạn, có phân phối gần chuẩn, **dù phân phối gốc có hình gì**. Trung bình của $n$ quan sát có độ lệch chuẩn $\frac{\sigma}{\sqrt{n}}$: muốn sai số giảm một nửa thì cần gấp **bốn** lượng dữ liệu.

**Ví dụ.** Tung đồng xu cân đối 100 lần. Số lần ngửa có kỳ vọng 50, độ lệch chuẩn $\sqrt{100 \cdot 0{,}5 \cdot 0{,}5} = 5$. Vì vậy khoảng 95% số lần làm thí nghiệm sẽ ra 40–60 lần ngửa.

**Tự kiểm tra phần xác suất.**
1. Rút hai lá từ bộ 52 lá, không hoàn lại. Xác suất cả hai là át?
2. $X \sim B(4;\ 0{,}5)$. Tính $P(X = 2)$.
3. Một máy hỏng trung bình 3 lần/tháng (Poisson). Xác suất một tháng không hỏng lần nào?

<details><summary>Đáp án</summary>

1. $\frac{4}{52} \cdot \frac{3}{51} = \frac{1}{221} \approx 0{,}0045$.
2. $C_4^2 \cdot 0{,}5^4 = \frac{6}{16} = 0{,}375$.
3. $e^{-3} \approx 0{,}0498$.

</details>

---

## Thống kê

### TK 10. Mẫu, tổng thể, ước lượng
**Hiểu nôm na.** Ta muốn biết một con số của **tổng thể** (ví dụ chiều cao trung bình của mọi sinh viên) nhưng chỉ đo được một **mẫu**. Ta thường muốn ước lượng không chệch (trung bình đúng mục tiêu) và có sai số nhỏ. Hai mong muốn này đôi khi phải đánh đổi: một ước lượng hơi chệch mà ít dao động có thể tốt hơn.

**Ví dụ.** Phương sai mẫu chia cho $n - 1$ thay vì $n$:

$$s^2 = \frac{1}{n - 1}\sum (x_i - \bar{x})^2.$$

Lý do: các độ lệch được tính quanh $\bar{x}$ của chính mẫu, nên luôn nhỏ hơn một chút so với độ lệch quanh trung bình thật. Chia cho $n - 1$ bù phần hụt đó **tính trung bình**: với dữ liệu độc lập cùng phân phối, phương sai hữu hạn, $E[s^2] = \sigma^2$. Với từng mẫu cụ thể thì $s^2$ vẫn có thể lệch, và $s$ vẫn hơi chệch.

**Lỗi hay gặp.** Mẫu không ngẫu nhiên. Hỏi ý kiến qua một trang web thì chỉ ra ý kiến của người vào trang web đó. Mẫu lệch thì cỡ mẫu lớn mấy cũng không cứu được.

### TK 11. Khoảng tin cậy
**Hiểu nôm na.** Khoảng tin cậy 95% cho trung bình: $\bar{x} \pm 1{,}96 \frac{\sigma}{\sqrt{n}}$. Dùng giá trị của phân phối $t$ thay cho 1,96 khi phải ước lượng $\sigma$ bằng $s$ và mẫu nhỏ. Khi đó cần tổng thể có phân phối gần chuẩn. "95%" là độ tin cậy của **phương pháp**: lặp lại việc lấy mẫu nhiều lần thì khoảng 95% số khoảng tạo ra chứa giá trị thật.

**Ví dụ.** Đo 100 sinh viên: $\bar{x} = 165$ cm, $s = 8$ cm. Khoảng tin cậy 95% xấp xỉ $165 \pm 1{,}96 \cdot \frac{8}{10} = 165 \pm 1{,}57$ cm.

**Lỗi hay gặp.** Nói "có 95% xác suất trung bình thật nằm trong khoảng 163,4–166,6". Trong cách hiểu tần suất, trung bình thật là một hằng số: nó nằm trong khoảng hoặc không.

### TK 12. Kiểm định giả thuyết và p-value
**Hiểu nôm na.** Đặt giả thuyết $H_0$ (ví dụ "đồng xu cân đối"). p-value là xác suất, **nếu $H_0$ đúng**, gặp dữ liệu lệch ít nhất như dữ liệu đã thấy. p-value nhỏ (thường dưới 0,05) thì bác bỏ $H_0$. Có hai loại sai lầm:
- loại I: bác bỏ $H_0$ trong khi nó đúng;
- loại II: không bác bỏ $H_0$ trong khi nó sai.

**Ví dụ.** Tung 100 lần được 60 lần ngửa. Theo XS 9, nếu đồng xu cân đối thì số ngửa ≈ $N(50, 5^2)$, nên $z = \frac{60 - 50}{5} = 2$. p-value hai phía khoảng 0,046 (khoảng 0,057 nếu hiệu chỉnh liên tục). Dữ liệu này nằm sát ngưỡng: đủ để nghi ngờ đồng xu, chưa đủ để chắc chắn.

**Lỗi hay gặp.** Hiểu p-value là "xác suất $H_0$ đúng", hoặc "p < 0,05 nghĩa là hiệu ứng lớn và quan trọng". Hiệp hội Thống kê Hoa Kỳ ra hẳn một tuyên bố về những hiểu lầm này (Wasserstein & Lazar, 2016).

### TK 13. Các kiểm định hay dùng
- **t-test:** so sánh trung bình (một mẫu, hai mẫu độc lập, hai mẫu ghép cặp).
- **Khi bình phương ($\chi^2$):** bảng tần số có khớp một phân phối không; hai biến phân loại có độc lập không.
- **ANOVA:** so sánh trung bình của nhiều nhóm cùng lúc, thay vì làm nhiều t-test, vì làm nhiều t-test thì sai lầm loại I cộng dồn.

### TK 14. Hồi quy tuyến tính
**Hiểu nôm na.** Tìm đường thẳng $\hat{y} = a + bx$ làm tổng bình phương phần dư nhỏ nhất. Hệ số góc là $b = \frac{\mathrm{cov}(x, y)}{\mathrm{var}(x)}$. $R^2$ là tỉ lệ biến động của $y$ mà đường thẳng giải thích được. Cách giải bằng ma trận ở [ĐS 11](05-dai-so-tuyen-tinh.md).

**Ví dụ (bộ bốn Anscombe, 1973).** Bốn bộ dữ liệu có cùng trung bình, cùng phương sai, cùng hệ số tương quan và cùng đường hồi quy. Vẽ ra thì khác hẳn nhau:
- một bộ thật sự tuyến tính;
- một bộ là đường cong;
- một bộ thẳng hàng nhưng có một điểm ngoại lai;
- một bộ gần như mọi điểm có cùng $x$.

Bài học: **luôn vẽ dữ liệu** và vẽ phần dư trước khi tin con số.

### TK 15. Ước lượng hợp lý cực đại (MLE)
**Hiểu nôm na.** Chọn tham số làm cho dữ liệu đã thấy có khả năng xảy ra cao nhất.

**Ví dụ.** Tung 10 lần được 7 lần ngửa. Hàm hợp lý là $L(p) = p^7 (1 - p)^3$. Lấy log rồi đạo hàm bằng 0: $\frac{7}{p} - \frac{3}{1 - p} = 0$, nên $\hat{p} = 0{,}7$.

### TK 16. Hướng đọc tiếp
- **Thống kê Bayes:** tiên nghiệm (prior) + dữ liệu → hậu nghiệm (posterior). Ví dụ cặp Beta–nhị thức.
- **Bootstrap** (Efron, 1979): lấy mẫu lại từ chính dữ liệu để ước lượng sai số khi không có công thức.
- **Xích Markov**, **hồi quy logistic**, **thiết kế thí nghiệm** (A/B testing).

**Tự kiểm tra phần thống kê.**
1. Mẫu 3, 5, 7: tính $\bar{x}$ và $s^2$.
2. Muốn khoảng tin cậy hẹp đi một nửa thì cỡ mẫu phải gấp mấy lần?
3. p-value = 0,03. Câu nào đúng: (a) xác suất $H_0$ đúng là 3%; (b) nếu $H_0$ đúng, dữ liệu lệch như vậy hoặc hơn có xác suất 3%?

<details><summary>Đáp án</summary>

1. $\bar{x} = 5$, $s^2 = \frac{4 + 0 + 4}{2} = 4$.
2. Gấp 4 lần, vì độ rộng tỉ lệ với $\frac{1}{\sqrt{n}}$.
3. (b).

</details>

---

## Nguồn của tệp này
- Blitzstein, J. K., & Hwang, J. (2019). *Introduction to Probability* (2nd ed.). CRC Press. Bản online miễn phí của tác giả; kèm bài giảng Harvard Stat 110.
- Grinstead, C. M., & Snell, J. L. (1997). *Introduction to Probability*. American Mathematical Society. Miễn phí (GNU FDL).
- Illowsky, B., & Dean, S. (2013; bản 2, 2023). *Introductory Statistics*. OpenStax, miễn phí (CC BY 4.0): TK 10–14 ở mức nhập môn.
- Wasserman, L. (2004). *All of Statistics*. Springer: tóm gọn xác suất và thống kê cho người học nhanh.
- Casella, G., & Berger, R. L. (2002). *Statistical Inference* (2nd ed.). Duxbury: mức nâng cao của TK 10–15.
- Kolmogorov, A. N. (1933). *Grundbegriffe der Wahrscheinlichkeitsrechnung*. Springer. (Tiên đề, XS 1.)
- Anscombe, F. J. (1973). Graphs in statistical analysis. *The American Statistician*, 27(1), 17–21. (TK 14.)
- Wasserstein, R. L., & Lazar, N. A. (2016). The ASA statement on p-values: Context, process, and purpose. *The American Statistician*, 70(2), 129–133. (TK 12.)
- Efron, B. (1979). Bootstrap methods: Another look at the jackknife. *The Annals of Statistics*, 7(1), 1–26. (TK 16.)
- MIT OpenCourseWare 18.05: *Introduction to Probability and Statistics* (Orloff & Bloom).
