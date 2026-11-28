/** Homepage / about profile data — single source of truth */

export const skills = [
  { name: "HTML / CSS", percent: 95, delay: 0 },
  { name: "JavaScript / TypeScript", percent: 85, delay: 0.1 },
  { name: "React / Vue", percent: 80, delay: 0.2 },
  { name: "Node.js", percent: 60, delay: 0.3 },
  { name: "Python", percent: 35, delay: 0.4 },
] as const;

export const hobbies = [
  { name: "玩电脑游戏", percent: 100, delay: 0 },
  { name: "听音乐", percent: 90, delay: 0.1 },
  { name: "观看体育赛事", percent: 90, delay: 0.2 },
  { name: "阅读", percent: 80, delay: 0.3 },
  { name: "游泳", percent: 75, delay: 0.4 },
] as const;

export const timeline = [
  {
    year: "2015—2019",
    text: "青岛大学，信息与计算科学专业。大学期间开始系统接触编程，也第一次认真做网页。",
  },
  {
    year: "2019—2020",
    text: "在家自学前端，恰逢疫情；从 HTML / CSS / JavaScript 到工程化，一点点补齐基础。",
  },
  {
    year: "2020—2023",
    text: "深圳聚领威锋科技，前端开发工程师。正式进入社会，也真正开始对代码负责。",
  },
  {
    year: "现在",
    text: "持续深耕前端，并向全栈与云原生拓展；用博客记录学习与思考。",
  },
] as const;
