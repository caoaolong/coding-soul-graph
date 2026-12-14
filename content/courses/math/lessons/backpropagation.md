# 反向传播

![计算图：实线为前向，虚线为反向梯度，每个节点的梯度由链式法则逐层相乘得到](images/backprop.svg)

## 计算图

$$
x \xrightarrow{\;w_1\;} z \xrightarrow{\;\sigma\;} h \xrightarrow{\;w_2\;} \hat y
\quad\Longrightarrow\quad
L = \tfrac{1}{2}\left(\hat y - y\right)^{2}
$$

## 链式法则

$$
\frac{\partial L}{\partial w_2}
= \frac{\partial L}{\partial \hat y} \cdot \frac{\partial \hat y}{\partial w_2}
= \left(\hat y - y\right) h
$$

$$
\frac{\partial L}{\partial w_1}
= \frac{\partial L}{\partial \hat y} \cdot \frac{\partial \hat y}{\partial h} \cdot \frac{\partial h}{\partial w_1}
= \left(\hat y - y\right)\, w_2\, \sigma'(z)\, x
$$

## 参数更新

$$
w_i \leftarrow w_i - \eta\,\frac{\partial L}{\partial w_i}
$$

## 逐层形式

$$
\delta^{(l)} = \left(W^{(l+1)\mathsf T} \delta^{(l+1)}\right) \odot \sigma'\!\left(z^{(l)}\right),
\qquad
\frac{\partial L}{\partial W^{(l)}} = \delta^{(l)} \left(a^{(l-1)}\right)^{\mathsf T}
$$

## 与最小二乘的关系

$$
L = \frac{1}{2}\sum_{i}\left(\hat y_i - y_i\right)^{2}
\;\Longrightarrow\;
\frac{\partial L}{\partial \hat y_i} = \hat y_i - y_i
$$

即反向传播在最简单的平方损失上，回传的正是最小二乘的残差；线性模型 + 平方损失时，梯度下降收敛到最小二乘解。
