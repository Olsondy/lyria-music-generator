# AudioMotion Visualizer 配置说明

## 当前配置效果

使用 **audiomotion-analyzer** 专业音频可视化库，提供电影级视觉效果。

### 预设参数

```typescript
mode: 5              // Octave bands（八度频段）- 圆滑频谱
gradient: 'rainbow'  // 彩虹渐变色
barSpace: 0.25       // 柱间距 25%
showPeaks: true      // 显示峰值线
reflexRatio: 0.3     // 倒影强度 30%
smoothing: 0.7       // 平滑度 70%
linearBoost: 1.8     // 振幅增益 1.8x
```

---

## 可用渐变方案

修改 `gradient` 参数切换风格：

| 渐变名称 | 效果描述 | 适用场景 |
|---------|---------|---------|
| `'rainbow'` | 🌈 彩虹渐变 | **当前使用** - 多彩音乐 |
| `'prism'` | 💎 棱镜光谱 | 电子音乐 |
| `'classic'` | 🎵 经典蓝紫 | 流行音乐 |
| `'orangered'` | 🔥 橙红火焰 | 摇滚/重金属 |
| `'steelblue'` | 🌊 钢蓝色 | 环境音乐 |
| `'apple'` | 🍎 苹果风格 | 简约设计 |

---

## 可视化模式

修改 `mode` 参数切换展示形式：

| 模式值 | 名称 | 效果 |
|-------|------|------|
| `0` | Discrete | 离散频率 |
| `1` | 1/24 octave | 精细频段 |
| `2` | 1/12 octave | 标准频段 |
| `3` | 1/8 octave | 宽频段 |
| `4` | 1/6 octave | 超宽频段 |
| `5` | 1/4 octave | **当前使用** - 圆滑频谱 |
| `10` | Line | 线条模式 |

---

## 高级效果开关

```typescript
// 峰值效果
showPeaks: true       // 显示峰值指示器
peakLine: true        // 峰值线条

// 倒影效果（镜像）
reflexRatio: 0.3      // 倒影高度比例 (0-1)
reflexAlpha: 0.15     // 倒影透明度
reflexBright: 1       // 倒影亮度

// LED 风格
ledBars: false        // 关闭 LED（当前平滑风格）
// ledBars: true      // 开启 LED（像素化）

// 亮度响应
lumiBars: true        // 根据频率调整亮度
```

---

## 性能调优

```typescript
// 高性能设备
loRes: false          // 高分辨率（当前）
smoothing: 0.7        // 高平滑度

// 低性能设备（如需优化）
loRes: true           // 低分辨率
smoothing: 0.5        // 低平滑度
```

---

## 推荐预设组合

### 1. 电子音乐 🎧
```typescript
mode: 5
gradient: 'prism'
barSpace: 0.1
ledBars: false
reflexRatio: 0.5
```

### 2. 复古风格 🕹️
```typescript
mode: 10
gradient: 'classic'
ledBars: true
showPeaks: false
reflexRatio: 0
```

### 3. 极简主义 ⚪
```typescript
mode: 2
gradient: 'steelblue'
barSpace: 0.4
showPeaks: false
reflexRatio: 0
```

---

## 实时调整 UI（可选功能）

可在高级控制中添加可视化配置：

```typescript
// 添加到 App.tsx 的高级控制区域
<select onChange={(e) => setVisualizerMode(Number(e.target.value))}>
  <option value={5}>Octave Bands</option>
  <option value={10}>Line Graph</option>
</select>

<select onChange={(e) => setVisualizerGradient(e.target.value)}>
  <option value="rainbow">Rainbow</option>
  <option value="prism">Prism</option>
  <option value="classic">Classic</option>
</select>
```

---

## 文档链接

- [AudioMotion 官方文档](https://audiomotion.dev/)
- [完整配置选项](https://github.com/hvianna/audioMotion-analyzer#constructor)
- [在线 Demo](https://audiomotion.dev/demo/)
