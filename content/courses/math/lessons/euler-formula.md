# 欧拉公式

![欧拉公式：复平面单位圆上的旋转](images/euler_unit_circle.svg)

## 定义

$$
e^{i\theta} = \cos\theta + i\sin\theta
$$

## 泰勒展开

$$
e^{z} = \sum_{n=0}^{\infty}\frac{z^{n}}{n!} = 1 + z + \frac{z^{2}}{2!} + \frac{z^{3}}{3!} + \cdots
$$

$$
e^{i\theta} =
\underbrace{\left(1 - \frac{\theta^{2}}{2!} + \frac{\theta^{4}}{4!} - \cdots\right)}_{\cos\theta}
+ i\underbrace{\left(\theta - \frac{\theta^{3}}{3!} + \frac{\theta^{5}}{5!} - \cdots\right)}_{\sin\theta}
$$

## 欧拉恒等式

$$
e^{i\pi} + 1 = 0
$$

## 推论

$$
(\cos\theta + i\sin\theta)^{n} = \cos n\theta + i\sin n\theta
$$

$$
\cos\theta = \frac{e^{i\theta} + e^{-i\theta}}{2},
\qquad
\sin\theta = \frac{e^{i\theta} - e^{-i\theta}}{2i}
$$

$$
z = r e^{i\theta}
\qquad (r = \lvert z \rvert,\ \theta = \arg z)
$$

$$
\omega_k = e^{2\pi i k / n},
\qquad k = 0,1,\dots,n-1
$$
