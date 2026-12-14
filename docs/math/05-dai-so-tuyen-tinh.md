# Đại số tuyến tính (đại học)

[← Lộ trình](README.md) · Cần hệ phương trình (chặng 4) và vectơ (chặng 5), xem [02-trung-hoc.md](02-trung-hoc.md). Học song song với Giải tích 1 được.

Đại số tuyến tính là toán của các phép biến đổi "thẳng": kéo giãn, xoay, chiếu, nhưng không bẻ cong. Đây là phần toán dùng nhiều nhất trong lập trình: đồ họa 3D, học máy, tìm kiếm, nén ảnh. Nên học song song hai cách nhìn: **hình học** (mũi tên, mặt phẳng, phép biến đổi) và **tính toán** (hàng, cột, khử Gauss).

---

## Đại số tuyến tính 1: hệ phương trình và ma trận

### ĐS 1. Vectơ và tổ hợp tuyến tính
**Hiểu nôm na.** Vectơ trong $\mathbb{R}^n$ là một danh sách $n$ số, hay một mũi tên trong không gian $n$ chiều. Hai phép toán gốc là cộng hai vectơ và nhân vectơ với một số. Tổ hợp tuyến tính $c_1\vec{v}_1 + c_2\vec{v}_2$ là "pha trộn" các vectơ theo tỉ lệ.

**Ví dụ.** Một suất ăn A có (đạm, béo) = (20, 10) gram, suất B có (10, 20) gram. Ăn 2 suất A và 1 suất B: $2(20, 10) + 1(10, 20) = (50, 40)$. Câu hỏi "pha bao nhiêu A, bao nhiêu B để được đúng (50, 40)?" chính là giải một hệ phương trình tuyến tính.

### ĐS 2. Hệ phương trình tuyến tính và khử Gauss
**Hiểu nôm na.** Dùng ba phép biến đổi hàng để đưa hệ về dạng bậc thang, rồi giải ngược từ dưới lên:
- đổi chỗ hai hàng;
- nhân một hàng với một số khác 0;
- cộng vào một hàng bội của hàng khác.

Ba phép này không làm đổi tập nghiệm.

**Ví dụ.**

$$\begin{cases} x + y + z = 6 \\ 2y + 5z = -4 \\ 2x + 5y - z = 27 \end{cases}$$

1. Lấy hàng 3 trừ 2 lần hàng 1: $3y - 3z = 15$, tức $y - z = 5$.
2. Lấy hàng 2 trừ 2 lần phương trình vừa được: $(2y + 5z) - 2(y - z) = -4 - 10$, tức $7z = -14$, nên $z = -2$.
3. Thế ngược lên: $y = 5 + z = 3$, rồi $x = 6 - 3 + 2 = 5$.
4. Thử lại cả ba phương trình: đúng.

**Lỗi hay gặp.** Nghĩ hệ $n$ phương trình $n$ ẩn luôn có đúng một nghiệm. Hệ có thể vô nghiệm hoặc vô số nghiệm, như hai đường thẳng song song hay trùng nhau ở [chặng 4](02-trung-hoc.md).

### ĐS 3. Ma trận và phép nhân ma trận
**Hiểu nôm na.** Ma trận $A$ là một phép biến đổi: nhận vectơ $\vec{x}$, trả về $A\vec{x}$. Hai cách nhìn $A\vec{x}$:
- theo cột: tổ hợp tuyến tính các cột của $A$ với hệ số lấy từ $\vec{x}$;
- theo hàng: mỗi phần tử là tích vô hướng của một hàng với $\vec{x}$.

Nhân hai ma trận $AB$ là làm phép $B$ trước, rồi phép $A$.

**Ví dụ.** Với $A = \begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$, $B = \begin{pmatrix} 1 & 0 \\ 1 & 1 \end{pmatrix}$:

$$AB = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}, \qquad BA = \begin{pmatrix} 1 & 1 \\ 1 & 2 \end{pmatrix}.$$

Vậy $AB \neq BA$. Trong đời thường cũng vậy: mặc áo rồi khoác áo khoác khác với khoác áo khoác rồi mặc áo.

**Lỗi hay gặp.** Coi phép nhân ma trận giao hoán. Dùng $(A + B)^2 = A^2 + 2AB + B^2$: đúng ra là $A^2 + AB + BA + B^2$.

### ĐS 4. Ma trận nghịch đảo
**Hiểu nôm na.** $A^{-1}$ là phép biến đổi làm ngược lại $A$: $A^{-1}A = I$. Không phải ma trận nào cũng có nghịch đảo. Phép "ép dẹt" (ép mặt phẳng thành một đường thẳng) làm mất thông tin, nên không đảo ngược được.

**Ví dụ.** Ma trận 2 × 2 có công thức:

$$\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}, \quad ad - bc \neq 0.$$

Ma trận lớn hơn thì dùng khử Gauss–Jordan trên ma trận ghép $[A \mid I]$.

**Lỗi hay gặp.** Giải $A\vec{x} = \vec{b}$ bằng cách tính $A^{-1}$ rồi nhân. Trên máy tính, khử Gauss (phân tích LU) nhanh hơn và ít sai số làm tròn hơn.

### ĐS 5. Định thức
**Hiểu nôm na.** $\det A$ là hệ số mà phép biến đổi nhân diện tích (hay thể tích) lên. Dấu âm nghĩa là phép biến đổi lật ngược hướng. $\det A = 0$ nghĩa là $A$ ép dẹt không gian, nên $A$ không khả nghịch. Ngoài ra $\det(AB) = \det A \cdot \det B$.

**Ví dụ.** $\det\begin{pmatrix} 3 & 0 \\ 0 & 2 \end{pmatrix} = 6$: hình vuông đơn vị thành hình chữ nhật 3 × 2, diện tích gấp 6. $\det\begin{pmatrix} 1 & 2 \\ 2 & 4 \end{pmatrix} = 0$: hai cột cùng phương, mặt phẳng bị ép thành một đường thẳng.

**Tự kiểm tra Đại số tuyến tính 1.**
1. Giải hệ $x + 2y = 5$, $3x - y = 1$ bằng khử Gauss.
2. Tính $\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$.
3. Tìm nghịch đảo của $\begin{pmatrix} 2 & 1 \\ 5 & 3 \end{pmatrix}$.

<details><summary>Đáp án</summary>

1. Hàng 2 trừ 3 lần hàng 1: $-7y = -14$, $y = 2$, $x = 1$.
2. $\begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}$ (đổi chỗ hai cột).
3. $\det = 1$, nghịch đảo là $\begin{pmatrix} 3 & -1 \\ -5 & 2 \end{pmatrix}$.

</details>

---

## Đại số tuyến tính 2: không gian vectơ và trị riêng

### ĐS 6. Không gian vectơ, độc lập tuyến tính, cơ sở, số chiều
**Hiểu nôm na.**
- Các vectơ **độc lập tuyến tính** khi không vectơ nào là tổ hợp tuyến tính của các vectơ còn lại: không có vectơ thừa.
- **Cơ sở** là một bộ vectơ độc lập và tạo ra được cả không gian.
- **Số chiều** là số vectơ trong một cơ sở; mọi cơ sở của cùng một không gian có cùng số vectơ.

Không gian vectơ không chỉ gồm mũi tên: đa thức, hàm số, tín hiệu cũng là vectơ.

**Ví dụ.** Các đa thức bậc không quá 2 tạo thành một không gian 3 chiều, với cơ sở $\{1, x, x^2\}$. Đa thức $3 - x + 2x^2$ có tọa độ $(3, -1, 2)$ trong cơ sở đó.

### ĐS 7. Hạng và bốn không gian con cơ bản
**Hiểu nôm na.** Hạng (rank) của $A$ là số tối đa các cột độc lập tuyến tính, cũng là số chiều của không gian ảnh. Strang gọi bốn không gian sau là bốn không gian con cơ bản:
- không gian cột;
- không gian nghiệm của $A\vec{x} = 0$, còn gọi là hạt nhân $\ker A$;
- không gian hàng;
- hạt nhân của $A^T$ ($\ker A^T$, nghiệm của $A^T\vec{y} = 0$).

Định lý hạng: $\mathrm{rank}(A) + \dim(\text{không gian nghiệm}) = n$, với $n$ là số cột.

**Ví dụ.** Với $A = \begin{pmatrix} 1 & 2 \\ 2 & 4 \end{pmatrix}$:
- hạng bằng 1;
- không gian nghiệm có số chiều $2 - 1 = 1$, sinh bởi $(2, -1)$;
- $A\vec{x} = \vec{b}$ chỉ có nghiệm khi $\vec{b}$ cùng phương với $(1, 2)$.

### ĐS 8. Ánh xạ tuyến tính và đổi cơ sở
**Hiểu nôm na.** Ánh xạ tuyến tính giữ nguyên phép cộng và phép nhân số: $T(a\vec{u} + b\vec{v}) = aT(\vec{u}) + bT(\vec{v})$. Mỗi ánh xạ tuyến tính có ma trận của nó: cột thứ $j$ là ảnh của vectơ cơ sở thứ $j$.

**Ví dụ.** Phép quay góc $\theta$ trong mặt phẳng: $(1, 0)$ thành $(\cos\theta, \sin\theta)$, $(0, 1)$ thành $(-\sin\theta, \cos\theta)$. Ma trận quay là

$$R_\theta = \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}.$$

Đồ họa máy tính và game xoay, co giãn, chiếu hình bằng chính những ma trận này.

**Đổi cơ sở.** Cùng một phép biến đổi có ma trận khác nhau tùy cơ sở. Nếu các cột của $P$ là cơ sở mới thì ma trận của phép biến đổi $A$ trong cơ sở mới là $P^{-1}AP$. Chọn cơ sở khéo thì ma trận đơn giản đi: chéo hóa ở ĐS 9 chính là chọn cơ sở gồm các vectơ riêng.

### ĐS 9. Trị riêng, vectơ riêng, chéo hóa
**Hiểu nôm na.** Vectơ riêng là hướng mà $A$ chỉ kéo giãn chứ không xoay: $A\vec{v} = \lambda\vec{v}$ với $\vec{v} \neq \vec{0}$ (nếu cho phép $\vec{v} = \vec{0}$ thì số nào cũng thành trị riêng), và $\lambda$ là trị riêng. Trị riêng tìm từ phương trình $\det(A - \lambda I) = 0$. Nếu có đủ vectơ riêng độc lập thì $A = PDP^{-1}$, với $D$ là ma trận chéo. Khi đó $A^k = PD^kP^{-1}$ tính rất nhanh.

**Ví dụ.**
- $A = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ có $\det(A - \lambda I) = (2 - \lambda)^2 - 1 = 0$, nên $\lambda = 3$ (vectơ riêng $(1, 1)$) hoặc $\lambda = 1$ (vectơ riêng $(1, -1)$). Thử lại: $A(1, 1) = (3, 3)$.
- Dãy Fibonacci: $\begin{pmatrix} F_{n+1} \\ F_n \end{pmatrix} = \begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}\begin{pmatrix} F_n \\ F_{n-1} \end{pmatrix}$. Trị riêng lớn nhất là tỉ lệ vàng $\frac{1 + \sqrt{5}}{2} \approx 1{,}618$, nên $\frac{F_{n+1}}{F_n} \to 1{,}618$.
- PageRank của Google ban đầu (Brin & Page, 1998) là vectơ riêng của ma trận liên kết giữa các trang web.

**Lỗi hay gặp.** Nghĩ ma trận nào cũng chéo hóa được. $\begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$ chỉ có một hướng riêng, nên không chéo hóa được.

**Tự kiểm tra Đại số tuyến tính 2.**
1. Ba vectơ $(1, 0, 1)$, $(0, 1, 1)$, $(1, 1, 2)$ có độc lập tuyến tính không?
2. Tìm trị riêng của $\begin{pmatrix} 4 & 1 \\ 2 & 3 \end{pmatrix}$.
3. Ma trận $3 \times 5$ có hạng 3. Không gian nghiệm có mấy chiều?

<details><summary>Đáp án</summary>

1. Không: vectơ thứ ba bằng tổng hai vectơ đầu.
2. $(4 - \lambda)(3 - \lambda) - 2 = \lambda^2 - 7\lambda + 10 = 0$, nên $\lambda = 5$ hoặc $\lambda = 2$.
3. $5 - 3 = 2$ chiều.

</details>

---

## Đại số tuyến tính 3: trực giao, bình phương tối thiểu, SVD

### ĐS 10. Tích vô hướng, trực giao, Gram–Schmidt
**Hiểu nôm na.** Tích vô hướng cho ta độ dài và góc. Một cơ sở trực chuẩn (các vectơ đôi một vuông góc, độ dài 1) làm mọi phép tính dễ: tọa độ của $\vec{x}$ theo vectơ $\vec{q}_i$ chỉ là $\vec{q}_i \cdot \vec{x}$. Thủ tục Gram–Schmidt biến một cơ sở bất kỳ thành cơ sở trực chuẩn: lần lượt bỏ phần chiếu lên các vectơ đã có, rồi chia cho độ dài. Viết lại bằng ma trận thì được phân tích $A = QR$.

### ĐS 11. Bình phương tối thiểu
**Hiểu nôm na.** Nhiều phương trình hơn ẩn số (nhiều điểm đo, ít tham số) thì thường không có nghiệm đúng. Ta tìm $\hat{x}$ làm $\|A\hat{x} - \vec{b}\|$ nhỏ nhất, tức là chiếu $\vec{b}$ xuống không gian cột của $A$. Điều kiện là phương trình chuẩn $A^TA\hat{x} = A^T\vec{b}$. Đây chính là hồi quy tuyến tính ở [TK 14](04-xac-suat-thong-ke.md).

**Ví dụ.** Tìm đường thẳng $y = c + mx$ gần nhất với ba điểm $(1, 1)$, $(2, 2)$, $(3, 2)$:

$$A = \begin{pmatrix} 1 & 1 \\ 1 & 2 \\ 1 & 3 \end{pmatrix},\quad \vec{b} = \begin{pmatrix} 1 \\ 2 \\ 2 \end{pmatrix},\quad A^TA = \begin{pmatrix} 3 & 6 \\ 6 & 14 \end{pmatrix},\quad A^T\vec{b} = \begin{pmatrix} 5 \\ 11 \end{pmatrix}.$$

1. Giải $3c + 6m = 5$ và $6c + 14m = 11$: được $m = \frac{1}{2}$, $c = \frac{2}{3}$.
2. Đường thẳng: $y = \frac{2}{3} + \frac{x}{2}$.
3. Kiểm tra: phần dư là $-\frac{1}{6}$, $\frac{1}{3}$, $-\frac{1}{6}$, có tổng bằng 0, đúng như phải có khi mô hình có hệ số tự do.

### ĐS 12. Ma trận đối xứng và định lý phổ
**Hiểu nôm na.** Ma trận đối xứng thực ($A = A^T$) luôn có trị riêng thực và một cơ sở trực chuẩn gồm các vectơ riêng: $A = Q\Lambda Q^T$. Ma trận xác định dương (mọi trị riêng dương) ứng với một "cái bát" hướng lên. Ma trận Hesse xác định dương tại một điểm dừng là điều kiện **đủ** để có cực tiểu địa phương ở [GT 12](03-giai-tich.md).

### ĐS 13. Phân tích giá trị kỳ dị (SVD) và PCA
**Hiểu nôm na.** **Mọi** ma trận (kể cả không vuông) viết được thành $A = U\Sigma V^T$: xoay (hoặc lật), kéo giãn theo các trục, rồi lại xoay (hoặc lật). Các giá trị kỳ dị $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$ cho biết từng hướng quan trọng tới đâu. Giữ $k$ giá trị lớn nhất cho ta xấp xỉ hạng $k$ tốt nhất của $A$ (định lý Eckart–Young, 1936).

**Ví dụ.**
- **Nén ảnh:** một ảnh xám 1000 × 1000 điểm là một ma trận. Giữ 50 giá trị kỳ dị lớn nhất thì cần lưu khoảng $50 \times (1000 + 1000 + 1) \approx 100.000$ số thay vì 1.000.000, mà ảnh vẫn nhận ra rõ.
- **PCA (phân tích thành phần chính):** làm SVD trên dữ liệu đã trừ trung bình để tìm các hướng dữ liệu biến động nhiều nhất, rồi giảm số chiều.

**Tự kiểm tra Đại số tuyến tính 3.**
1. Hai vectơ $(1, 1, 0)$ và $(1, -1, 1)$ có vuông góc không?
2. Phương trình chuẩn của bài bình phương tối thiểu là gì?
3. Vì sao ma trận đối xứng $\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}$ là xác định dương?

<details><summary>Đáp án</summary>

1. Có: $1 - 1 + 0 = 0$.
2. $A^TA\hat{x} = A^T\vec{b}$.
3. Hai trị riêng 3 và 1 đều dương (ĐS 9).

</details>

---

## Nguồn của tệp này
- Strang, G. (2023). *Introduction to Linear Algebra* (6th ed.). Wellesley-Cambridge Press. Kèm bài giảng MIT OpenCourseWare 18.06 của chính tác giả. Bốn không gian con cơ bản (ĐS 7) theo cách trình bày của Strang.
- 3Blue1Brown (2016). *Essence of Linear Algebra*, loạt video trên YouTube: cách nhìn hình học cho ĐS 1–9.
- Axler, S. (2024). *Linear Algebra Done Right* (4th ed.). Springer, bản truy cập mở: hướng chứng minh, sau ĐS 6.
- Boyd, S., & Vandenberghe, L. (2018). *Introduction to Applied Linear Algebra: Vectors, Matrices, and Least Squares*. Cambridge University Press, bản PDF miễn phí của tác giả: ĐS 11 và các ứng dụng.
- Nguyễn Đình Trí, Tạ Văn Đĩnh, Nguyễn Hồ Quỳnh. *Toán học cao cấp*, tập 1 (Đại số và hình học giải tích). NXB Giáo dục.
- Eckart, C., & Young, G. (1936). The approximation of one matrix by another of lower rank. *Psychometrika*, 1(3), 211–218. (ĐS 13.)
- Brin, S., & Page, L. (1998). The anatomy of a large-scale hypertextual Web search engine. *Computer Networks and ISDN Systems*, 30(1–7), 107–117. (PageRank, ĐS 9.)
