import { createRouter, type RouterHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import ResearchView from './views/ResearchView.vue'

export function createAppRouter(history: RouterHistory) {
  return createRouter({
    history,
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/investigacion/:researchId', name: 'research', component: ResearchView, props: true },
    ],
  })
}
