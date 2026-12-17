// Monday at midnight in Shanghai. Keep published generators stable for old threads.
const WEEK_MS = 7 * 86400000;
const WEEK_START = Date.parse('2026-12-14T00:00:00+08:00');
const currentWeek = () => Math.max(0, Math.floor((Date.now()-WEEK_START)/WEEK_MS));
const weekDate = n => new Date(WEEK_START+n*WEEK_MS+8*3600000).toISOString().slice(0,10);
let selectedWeek = currentWeek();

function practicePair(week){
  if (week === 0) return QOTW;
  const n = 3 + Math.floor((week-1)/3);
  const bi = (en,zh) => ({en,zh});
  function problem(topic,title,question,hints,solution){
    return {...title,tag:topic,bEn:question.en,bZh:question.zh,hints,
      aEn:solution.en,aZh:solution.zh,mEn:'Practice variation',mZh:'变式练习'};
  }
  switch ((week-1)%3){
    case 0: return [
      problem(bi('Series','数列求和'),bi('A sum that disappears','消失的和'),
        bi(`Evaluate ∑ from k = 1 to ${n*10} of 1/[k(k+1)].`,`求和，从 k = 1 到 ${n*10}，每项为 1/[k(k+1)]。`),
        [bi('Try partial fractions.','试试部分分式。'),bi('Subtract two consecutive reciprocals.','把相邻的两个倒数相减。'),bi('Which two terms survive?','最后只剩哪两项？')],
        bi(`1/[k(k+1)] = 1/k − 1/(k+1). All interior terms cancel, leaving 1 − 1/${10*n+1} = ${10*n}/${10*n+1}.`,`1/[k(k+1)] = 1/k − 1/(k+1)。中间各项相消，得 1 − 1/${10*n+1} = ${10*n}/${10*n+1}。`)),
      problem(bi('Number theory','数论'),bi('A hidden rectangle','藏起来的矩形'),
        bi(`Find all ordered positive integer pairs with xy − ${n}(x+y) = 1 − ${n*n}.`,`求满足 xy − ${n}(x+y) = 1 − ${n*n} 的所有正整数有序对。`),
        [bi('Move the constant.','移动常数项。'),bi('Factor using x and y shifted by the same amount.','把 x 和 y 同时平移再分解。'),bi('Include negative factors of 1.','别忘了 1 的负因数。')],
        bi(`(x−${n})(y−${n}) = 1. Both factors are 1 or both are −1, so x = y = ${n+1} or x = y = ${n-1}.`,`(x−${n})(y−${n}) = 1。两因数同为 1 或同为 −1，故 x = y = ${n+1} 或 x = y = ${n-1}。`))
    ];
    case 1: return [
      problem(bi('Calculus','微积分'),bi('A tangent through zero','过原点的切线'),
        bi(`Find both tangents from the origin to y = x² + ${n*n}.`,`求过原点且与 y = x² + ${n*n} 相切的两条直线。`),
        [bi('Call the contact coordinate t.','设切点横坐标为 t。'),bi('The slope is 2t.','斜率为 2t。'),bi('Set the intercept to zero.','令截距为零。')],
        bi(`The tangent is y = 2tx + ${n*n} − t². Thus t = ±${n}, giving y = ±${2*n}x.`,`切线为 y = 2tx + ${n*n} − t²。令截距为零得 t = ±${n}，故 y = ±${2*n}x。`)),
      problem(bi('Combinatorics','组合数学'),bi('A pair with a prescribed sum','和固定的一对数'),
        bi(`How many distinct numbers from 1 to ${2*n} guarantee a pair summing to ${2*n+1}? Find the minimum.`,`从 1 到 ${2*n} 至少选多少个不同整数，才能保证其中两数之和为 ${2*n+1}？`),
        [bi('Pair the extremes.','首尾配对。'),bi('Count the pairs.','一共有几对？'),bi('Show one fewer can fail.','举出少选一个时的反例。')],
        bi(`There are ${n} complementary pairs. Choosing ${n+1} forces a full pair by pigeonhole. Choosing 1 through ${n} avoids one.`,`共有 ${n} 对互补数。由抽屉原理，选 ${n+1} 个必选中完整一对。只选 1 到 ${n} 则没有这样的一对。`))
    ];
    default: return [
      problem(bi('Trigonometry','三角函数'),bi('Count the crossings','交点有几个'),
        bi(`Count solutions of sin(${n}x) = 1/2 for 0 ≤ x < 2π.`,`在 0 ≤ x < 2π 内，sin(${n}x) = 1/2 有多少个解？`),
        [bi('Substitute t = nx, where n is the coefficient of x.','令 t 等于正弦函数的自变量。'),bi('Count full periods.','数一数完整周期。'),bi('Use the two angles in one period.','找出一个周期内的两个角。')],
        bi(`Each period gives π/6 and 5π/6 modulo 2π. There are ${n} periods, hence ${2*n} solutions.`,`每个周期内对应 π/6 和 5π/6 两个角。共 ${n} 个周期，故有 ${2*n} 个解。`)),
      problem(bi('Proof','证明'),bi('A sharp lower bound','最佳下界'),
        bi(`For positive x, prove x + ${n*n}/x ≥ ${2*n} and find equality.`,`设 x > 0，证明 x + ${n*n}/x ≥ ${2*n}，并求等号成立条件。`),
        [bi('Subtract the bound.','先减去下界。'),bi('Use denominator x.','通分到分母 x。'),bi('Look for a square.','找一个完全平方。')],
        bi(`The difference is (x−${n})²/x ≥ 0, with equality exactly at x = ${n}.`,`两边之差为 (x−${n})²/x ≥ 0，当且仅当 x = ${n} 时取等号。`))
    ];
  }
}
