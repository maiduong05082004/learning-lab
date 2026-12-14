# Giải tích (đại học)

[← Lộ trình](README.md) · Cần xong chặng 5 ([02-trung-hoc.md](02-trung-hoc.md)).

Giải tích là toán của **thay đổi** (đạo hàm) và **tích luỹ** (tích phân). Ở phổ thông, ta dùng quy tắc tính toán. Ở đại học, ta hỏi thêm vì sao quy tắc đúng: mọi thứ dựng trên khái niệm giới hạn.

---

## Giải tích 1: hàm một biến

### GT 1. Số thực và vì sao cần nó
**Hiểu nôm na.** Số hữu tỉ (phân số) có "lỗ hổng": $\sqrt{2}$ không phải phân số. Số thực lấp kín các lỗ hổng đó. Mọi tập con khác rỗng của $\mathbb{R}$ bị chặn trên đều có cận trên đúng (supremum), tức cận trên nhỏ nhất. Tính chất này là nền của mọi định lý giới hạn về sau.

**Ví dụ.** Chứng minh $\sqrt{2}$ không hữu tỉ, bằng phản chứng.
1. Giả sử $\sqrt{2} = \frac{p}{q}$ với phân số tối giản. Khi đó $p^2 = 2q^2$, nên $p^2$ chẵn, suy ra $p$ chẵn.
2. Đặt $p = 2k$: $4k^2 = 2q^2$, nên $q^2 = 2k^2$, suy ra $q$ cũng chẵn.
3. Cả $p$ và $q$ đều chẵn, trái với giả thiết tối giản. Vậy $\sqrt{2}$ không hữu tỉ.

### GT 2. Giới hạn dãy (định nghĩa ε–N)
**Hiểu nôm na.** $u_n \to L$ nghĩa là: ai đưa ra một sai số $\varepsilon > 0$ nhỏ tới đâu, ta cũng chỉ ra được một chỗ $N$ mà từ đó trở đi mọi $u_n$ cách $L$ không quá $\varepsilon$.

$$\forall \varepsilon > 0,\ \exists N,\ \forall n > N:\ |u_n - L| < \varepsilon.$$

**Ví dụ.** Chứng minh $\frac{1}{n} \to 0$: cho $\varepsilon > 0$, chọn $N > \frac{1}{\varepsilon}$. Với mọi $n > N$ thì $\left|\frac{1}{n} - 0\right| = \frac{1}{n} < \frac{1}{N} < \varepsilon$.

**Lỗi hay gặp.** Chọn $N$ trước rồi mới cho $\varepsilon$. Thứ tự lượng từ quyết định nghĩa: $N$ được phép phụ thuộc vào $\varepsilon$.

### GT 3. Giới hạn hàm và tính liên tục
**Hiểu nôm na.** $\lim_{x \to a} f(x) = L$ nghĩa là $f(x)$ gần $L$ tùy ý, miễn $x$ đủ gần $a$ (và khác $a$):

$$\forall \varepsilon > 0,\ \exists \delta > 0:\ 0 < |x - a| < \delta \Rightarrow |f(x) - L| < \varepsilon.$$

$f$ liên tục tại $a$ nếu $\lim_{x \to a} f(x) = f(a)$: vẽ đồ thị qua $a$ không phải nhấc bút. Hai định lý hay dùng với hàm liên tục trên đoạn $[a, b]$:
- **Giá trị trung gian:** hàm đi từ giá trị âm sang giá trị dương thì phải đi qua 0.
- **Weierstrass:** hàm luôn đạt giá trị lớn nhất và nhỏ nhất trên đoạn.

**Ví dụ.** Phương trình $x^3 + x - 1 = 0$ có nghiệm trong khoảng $(0, 1)$, vì $f(0) = -1 < 0$ và $f(1) = 1 > 0$. Đây cũng là ý của phương pháp chia đôi: chia đôi khoảng nhiều lần, mỗi lần giữ nửa có đổi dấu, để tìm nghiệm bằng máy.

**Lỗi hay gặp.** Dùng định lý giá trị trung gian cho hàm không liên tục. Ví dụ $f(x) = \frac{1}{x}$ trên $[-1, 1]$ đổi dấu nhưng không bằng 0 ở đâu cả.

### GT 4. Đạo hàm
**Hiểu nôm na.** Đạo hàm là giới hạn của độ dốc cát tuyến:

$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}.$$

**Ví dụ.**
- $(x^2)' = \lim_{h \to 0} \frac{2xh + h^2}{h} = \lim_{h \to 0} (2x + h) = 2x$.
- Hàm hợp (chain rule): $\big(\sin(x^2)\big)' = \cos(x^2) \cdot 2x$.

**Lỗi hay gặp.**
- Quên nhân đạo hàm của hàm bên trong: viết $\big(\sin(x^2)\big)' = \cos(x^2)$.
- Nghĩ liên tục thì khả vi. $|x|$ liên tục tại 0 nhưng không có đạo hàm ở đó (đồ thị gãy góc). Chiều ngược lại thì đúng: khả vi thì liên tục.

### GT 5. Định lý giá trị trung bình, L'Hôpital, Taylor
**Hiểu nôm na.**
- **Lagrange:** nếu $f$ liên tục trên $[a, b]$ và khả vi trong khoảng, thì có điểm $c$ với $f'(c) = \frac{f(b) - f(a)}{b - a}$. Đi 120 km hết 2 giờ thì có ít nhất một lúc đồng hồ tốc độ chỉ đúng 60 km/h.
- **L'Hôpital:** gặp dạng $\frac{0}{0}$ hay $\frac{\infty}{\infty}$, nếu giới hạn $\lim \frac{f'}{g'}$ tồn tại (và $g' \neq 0$ gần điểm đang xét) thì $\lim \frac{f}{g}$ bằng giới hạn đó. Nếu $\lim \frac{f'}{g'}$ không tồn tại thì quy tắc không kết luận được gì: $\frac{x + \sin x}{x} \to 1$ khi $x \to \infty$, nhưng $\frac{1 + \cos x}{1}$ không có giới hạn.
- **Taylor:** gần một điểm, hàm trơn xấp xỉ được bằng đa thức.

**Ví dụ.**
- $\lim_{x \to 0} \frac{e^x - 1}{x} = \lim_{x \to 0} \frac{e^x}{1} = 1$.
- $e^x \approx 1 + x + \frac{x^2}{2}$ và $\sin x \approx x - \frac{x^3}{6}$ khi $x$ nhỏ. Với $x = 0{,}1$: công thức cho $0{,}0998333$, còn $\sin 0{,}1 = 0{,}0998334\ldots$; sai số chưa tới $10^{-7}$.

**Lỗi hay gặp.** Dùng L'Hôpital khi không phải dạng vô định. Ví dụ $\lim_{x \to 0} \frac{x + 1}{x + 2} = \frac{1}{2}$, nhưng nếu đạo hàm tử và mẫu sẽ ra 1, sai.

### GT 6. Ứng dụng đạo hàm
**Hiểu nôm na.** Dấu của $f'$ cho biết hàm tăng hay giảm; dấu của $f''$ cho biết đồ thị cong lên hay cong xuống. Phương pháp Newton tìm nghiệm bằng cách đi theo tiếp tuyến:

$$x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}.$$

**Ví dụ.** Tìm $\sqrt{2}$ với $f(x) = x^2 - 2$, bắt đầu từ $x_0 = 1$:

| Bước | Giá trị |
|---|---|
| $x_1$ | $1{,}5$ |
| $x_2$ | $1{,}416667$ |
| $x_3$ | $1{,}414216$ |

Sau ba bước đã đúng 5 chữ số thập phân ($\sqrt{2} = 1{,}414214\ldots$). Máy tính dùng các phương pháp thuộc họ này.

### GT 7. Tích phân xác định và các kỹ thuật tính
**Hiểu nôm na.** Tích phân là giới hạn của tổng Riemann: chia $[a, b]$ thành các dải mỏng, cộng diện tích các hình chữ nhật, rồi cho bề rộng dải về 0. Định lý cơ bản của giải tích có hai phần, với $f$ liên tục trên $[a, b]$:
- hàm $F(x) = \int_a^x f(t)\,dt$ có đạo hàm $F'(x) = f(x)$: lấy tích phân rồi đạo hàm thì về lại $f$;
- nếu $G$ là một nguyên hàm bất kỳ của $f$ thì $\int_a^b f(x)\,dx = G(b) - G(a)$: muốn tính tích phân thì tìm nguyên hàm.

Ba kỹ thuật chính:
- **đổi biến:** đảo ngược quy tắc hàm hợp;
- **từng phần:** đảo ngược quy tắc tích, $\int u\,dv = uv - \int v\,du$;
- **phân thức đơn giản:** tách một phân thức thành tổng các phân thức dễ tích phân.

**Ví dụ.**
- Từng phần: $\int x e^x\,dx$, đặt $u = x$, $dv = e^x dx$: $= x e^x - \int e^x\,dx = e^x(x - 1) + C$.
- Đổi biến: $\int 2x \cos(x^2)\,dx$, đặt $t = x^2$: $= \sin(x^2) + C$.

**Lỗi hay gặp.** Đổi biến trong tích phân xác định mà quên đổi cận.

### GT 8. Tích phân suy rộng
**Hiểu nôm na.** Tích phân trên khoảng vô hạn (hay tại chỗ hàm tiến ra vô cùng) được định nghĩa bằng giới hạn. Diện tích của một miền dài vô hạn vẫn có thể hữu hạn.

**Ví dụ.**
- $\int_1^\infty \frac{dx}{x^2} = \lim_{b \to \infty}\left(1 - \frac{1}{b}\right) = 1$: hội tụ.
- $\int_1^\infty \frac{dx}{x} = \lim_{b \to \infty} \ln b = \infty$: phân kỳ.
- $\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}$ (tính ở mục GT 13). Tích phân này là gốc của phân phối chuẩn trong xác suất.

### GT 9. Chuỗi số và chuỗi lũy thừa
**Hiểu nôm na.** Chuỗi $\sum u_n$ hội tụ khi tổng riêng $S_N = u_1 + \dots + u_N$ có giới hạn. Số hạng tiến về 0 là **cần**, nhưng chưa **đủ**. Các cách xét hội tụ: so sánh, tỉ số (d'Alembert), căn (Cauchy), tích phân.

**Ví dụ.**
- Chuỗi điều hòa $1 + \frac{1}{2} + \frac{1}{3} + \dots$ phân kỳ, dù số hạng tiến về 0. Gom nhóm: $\left(\frac{1}{3} + \frac{1}{4}\right) > \frac{1}{2}$, $\left(\frac{1}{5} + \dots + \frac{1}{8}\right) > \frac{1}{2}$, … Có vô số nhóm, mỗi nhóm lớn hơn $\frac{1}{2}$.
- $\sum \frac{1}{n^2} = \frac{\pi^2}{6}$ hội tụ (bài toán Basel, Euler giải năm 1734).
- Chuỗi Taylor $e^x = \sum_{n=0}^\infty \frac{x^n}{n!}$ hội tụ với mọi $x$.

**Lỗi hay gặp.** Thấy $u_n \to 0$ là kết luận chuỗi hội tụ. Chuỗi điều hòa là phản ví dụ.

**Tự kiểm tra Giải tích 1.**
1. Tính $\lim_{x \to 0} \frac{1 - \cos x}{x^2}$.
2. Đạo hàm của $f(x) = x^2 e^{3x}$.
3. $\int_0^{\pi} \sin x\,dx = ?$
4. Chuỗi $\sum \frac{2^n}{n!}$ hội tụ hay phân kỳ?

<details><summary>Đáp án</summary>

1. $\frac{1}{2}$ (L'Hôpital hai lần, hoặc Taylor: $1 - \cos x \approx \frac{x^2}{2}$).
2. $2x e^{3x} + 3x^2 e^{3x} = x e^{3x}(2 + 3x)$.
3. $[-\cos x]_0^\pi = 2$.
4. Hội tụ: tỉ số $\frac{u_{n+1}}{u_n} = \frac{2}{n+1} \to 0 < 1$. Tổng bằng $e^2 - 1$ nếu bắt đầu từ $n = 1$.

</details>

---

## Giải tích 2: hàm nhiều biến

### GT 10. Hàm nhiều biến, đạo hàm riêng, gradient
**Hiểu nôm na.** $f(x, y)$ giống một bản đồ địa hình: độ cao phụ thuộc hai tọa độ. Đạo hàm riêng $f_x$ là độ dốc khi chỉ đi theo hướng $x$. Gradient $\nabla f = (f_x, f_y)$ chỉ hướng dốc lên nhanh nhất và vuông góc với đường đồng mức.

**Ví dụ.** $f = x^2 + 3xy$: $f_x = 2x + 3y$, $f_y = 3x$. Tại $(1, 2)$: $\nabla f = (8, 3)$. Học máy (machine learning) dùng ý này: **gradient descent** đi ngược hướng gradient để giảm hàm lỗi.

### GT 11. Quy tắc hàm hợp và ma trận Jacobi
**Hiểu nôm na.** Khi $x$, $y$ lại phụ thuộc $t$, thì $\frac{df}{dt} = f_x \frac{dx}{dt} + f_y \frac{dy}{dt}$. Mọi đạo hàm riêng của một ánh xạ nhiều chiều xếp thành ma trận Jacobi. Đây là phép xấp xỉ tuyến tính tốt nhất của ánh xạ, nơi giải tích gặp đại số tuyến tính.

### GT 12. Cực trị và nhân tử Lagrange
**Hiểu nôm na.** Điểm dừng là nơi $\nabla f = 0$. Ma trận Hesse (các đạo hàm cấp hai) cho biết đó là cực tiểu, cực đại hay điểm yên ngựa. Với hai biến, xét $D = f_{xx}f_{yy} - f_{xy}^2$:
- $D > 0$ và $f_{xx} > 0$: cực tiểu;
- $D > 0$ và $f_{xx} < 0$: cực đại;
- $D < 0$: điểm yên ngựa;
- $D = 0$: chưa kết luận được (ví dụ $x^4 + y^4$ có cực tiểu tại gốc, $x^4 - y^4$ thì không, dù cả hai có $D = 0$ ở đó).

Đây là cực trị **địa phương**, và cần các đạo hàm riêng cấp hai liên tục.

Tìm cực trị khi có ràng buộc $g = 0$: giải $\nabla f = \lambda \nabla g$.

**Ví dụ.** Hình chữ nhật chu vi 20 có diện tích lớn nhất bao nhiêu? Tìm cực đại $f = xy$ với ràng buộc $x + y = 10$.
- $\nabla f = (y, x)$ và $\nabla g = (1, 1)$, nên $y = \lambda$ và $x = \lambda$.
- Suy ra $x = y = 5$: hình vuông, diện tích 25.

**Lỗi hay gặp.** Với $f = x^2 - y^2$, gốc tọa độ có $\nabla f = 0$ nhưng là điểm yên ngựa ($D = -4 < 0$), không phải cực trị.

### GT 13. Tích phân bội và đổi biến
**Hiểu nôm na.** Tích phân kép cộng giá trị của $f$ trên cả một miền phẳng: thể tích dưới mặt cong. Định lý Fubini cho phép tính lần lượt theo từng biến. Khi đổi biến thì nhân thêm trị tuyệt đối của định thức Jacobi, $|\det J|$. Với tọa độ cực, $dA = r\,dr\,d\theta$.

**Ví dụ.** Tính $I = \int_{-\infty}^{\infty} e^{-x^2}\,dx$.
1. Ta có $I^2 = \iint_{\mathbb{R}^2} e^{-(x^2 + y^2)}\,dx\,dy$ (hàm dưới dấu tích phân dương, nên được tách thành tích hai tích phân; định lý Tonelli).
2. Đổi sang tọa độ cực: $I^2 = \int_0^{2\pi}\!\int_0^\infty e^{-r^2} r\,dr\,d\theta = 2\pi \cdot \frac{1}{2} = \pi$.
3. Vì $I > 0$ nên $I = \sqrt{\pi}$.

### GT 14. Tích phân đường, tích phân mặt; Green, Stokes, Gauss
**Hiểu nôm na.**
- Tích phân đường của một trường lực là công khi đi dọc đường cong.
- Tích phân mặt của một trường dòng chảy là thông lượng đi qua mặt.

Ba định lý cùng một ý: tổng một đại lượng "bên trong" miền bằng một đại lượng đo "trên biên":
- **Green:** trong mặt phẳng;
- **Stokes:** độ xoáy qua mặt bằng lưu số quanh biên của mặt;
- **Gauss–Ostrogradsky:** độ phân kỳ trong khối bằng thông lượng qua mặt bao.

Đây là ngôn ngữ của điện từ học (các phương trình Maxwell).

**Tự kiểm tra Giải tích 2.**
1. Gradient của $f = x^2 y + y^3$ tại $(1, 1)$?
2. Cực trị của $f = x^2 + y^2 - 2x$?
3. $\iint_D 1\,dA$ với $D$ là hình tròn bán kính 2 (dùng tọa độ cực)?

<details><summary>Đáp án</summary>

1. $(2xy,\ x^2 + 3y^2) = (2, 4)$.
2. $\nabla f = (2x - 2, 2y) = 0$ tại $(1, 0)$; $D = 2 \cdot 2 - 0 = 4 > 0$ và $f_{xx} = 2 > 0$: cực tiểu, $f = -1$.
3. $\int_0^{2\pi}\!\int_0^2 r\,dr\,d\theta = 4\pi$.

</details>

---

## Giải tích 3: phương trình vi phân và giải tích thực

### GT 15. Phương trình vi phân cấp một
**Hiểu nôm na.** Phương trình vi phân cho biết một đại lượng **thay đổi** thế nào; giải nó là tìm chính đại lượng đó. $y' = ky$ nói "tốc độ tăng tỉ lệ với lượng hiện có", và nghiệm là $y = Ce^{kt}$.

**Ví dụ.** Carbon-14 có chu kỳ bán rã khoảng 5730 năm: $N(t) = N_0 e^{-kt}$ với $k = \frac{\ln 2}{5730}$. Mẫu gỗ còn 25% lượng C-14 ban đầu, tức đã qua hai chu kỳ bán rã: khoảng 11.460 năm.

### GT 16. Phương trình tuyến tính cấp hai hệ số hằng
**Hiểu nôm na.** Với $ay'' + by' + cy = 0$, thử tìm nghiệm dạng $y = e^{rt}$ thì được phương trình đặc trưng $ar^2 + br + c = 0$. Có ba trường hợp:
- hai nghiệm thực khác nhau $r_1, r_2$: $y = C_1 e^{r_1 t} + C_2 e^{r_2 t}$;
- nghiệm kép $r$: $y = (C_1 + C_2 t)e^{rt}$;
- nghiệm phức $\alpha \pm i\beta$: $y = e^{\alpha t}(A\cos\beta t + B\sin\beta t)$, dao động tắt dần khi $\alpha < 0$.

**Ví dụ.** $y'' + \omega^2 y = 0$ có phương trình đặc trưng $r^2 + \omega^2 = 0$, nghiệm $r = \pm i\omega$. Nghiệm $y = A\cos\omega t + B\sin\omega t$ là dao động điều hòa (lò xo, con lắc với góc nhỏ, mạch LC).

### GT 17. Giải tích thực: hội tụ đều
**Hiểu nôm na.** Dãy hàm $f_n$ hội tụ **từng điểm** về $f$ chưa đủ để giữ tính liên tục, hay để đổi thứ tự lấy giới hạn và tích phân. Trên một đoạn $[a, b]$, hội tụ **đều** (sai số nhỏ cùng lúc trên toàn đoạn) thì đủ cho cả hai. Trên miền không bị chặn thì chưa đủ để đổi lim và tích phân: $f_n = \frac{1}{n}$ trên $[0, n]$ (bằng 0 ngoài đoạn đó) hội tụ đều về 0, nhưng $\int f_n = 1$ với mọi $n$.

**Ví dụ.** $f_n(x) = x^n$ trên $[0, 1]$. Mỗi $f_n$ liên tục. Giới hạn từng điểm là $f(x) = 0$ khi $x < 1$ và $f(1) = 1$, một hàm không liên tục. Vậy hội tụ ở đây không đều.

**Tự kiểm tra Giải tích 3.**
1. Giải $y' = -2y$ với $y(0) = 5$.
2. Giải $y'' - 3y' + 2y = 0$.
3. Dãy $f_n(x) = \frac{x}{n}$ có hội tụ đều về 0 trên $[0, 1]$ không? Trên cả $\mathbb{R}$ thì sao?

<details><summary>Đáp án</summary>

1. $y = 5e^{-2t}$.
2. $r^2 - 3r + 2 = 0$, $r = 1$ hoặc $r = 2$: $y = C_1 e^t + C_2 e^{2t}$.
3. Trên $[0, 1]$: có, vì $|f_n(x)| \le \frac{1}{n}$ với mọi $x$. Trên $\mathbb{R}$: không, vì với mỗi $n$ luôn có $x$ (ví dụ $x = n$) làm $f_n(x) = 1$.

</details>

### GT 18. Hướng đọc tiếp
- Chuỗi Fourier: viết một tín hiệu tuần hoàn thành tổng các sin và cos (nén âm thanh, xử lý ảnh).
- Tích phân Lebesgue: cách tích phân tổng quát hơn Riemann. Đây là nền của xác suất hiện đại.

---

## Nguồn của tệp này
- Stewart, J. *Calculus: Early Transcendentals* (nhiều lần tái bản, Cengage): giáo trình chuẩn cho GT 1–14.
- Strang, G., & Herman, E. (2016). *Calculus*, Volumes 1–3. OpenStax, miễn phí trên openstax.org (giấy phép CC BY-NC-SA 4.0).
- Spivak, M. *Calculus* (4th ed., 2008, Publish or Perish): đọc thêm phần chứng minh chặt, GT 1–3.
- Nguyễn Đình Trí, Tạ Văn Đĩnh, Nguyễn Hồ Quỳnh. *Toán học cao cấp*, tập 2 và 3. NXB Giáo dục: giáo trình quen thuộc ở các trường kỹ thuật Việt Nam.
- Boyce, W. E., & DiPrima, R. C. *Elementary Differential Equations and Boundary Value Problems* (Wiley): GT 15–16.
- MIT OpenCourseWare: 18.01 Single Variable Calculus, 18.02 Multivariable Calculus, 18.03 Differential Equations.
- 3Blue1Brown (2017). *Essence of Calculus*, loạt video trên YouTube: trực quan hoá đạo hàm, tích phân, Taylor.
