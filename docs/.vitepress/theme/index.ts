import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import HeroBox from './components/HeroBox.vue'
import PageBox from './components/PageBox.vue'
import FamilyCard from './components/FamilyCard.vue'
import FamilyDirectory from './components/FamilyDirectory.vue'
import FamilyProfile from './components/FamilyProfile.vue'
import FeaturedFamilies from './components/FeaturedFamilies.vue'
import SayHelloBox from './components/SayHelloBox.vue'
import GentleSupportBox from './components/GentleSupportBox.vue'
import StatsStrip from './components/StatsStrip.vue'
import RegisterButton from './components/RegisterButton.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('PageBox', PageBox)
    app.component('HeroBox', HeroBox)
    app.component('FamilyCard', FamilyCard)
    app.component('FamilyDirectory', FamilyDirectory)
    app.component('FamilyProfile', FamilyProfile)
    app.component('FeaturedFamilies', FeaturedFamilies)
    app.component('SayHelloBox', SayHelloBox)
    app.component('GentleSupportBox', GentleSupportBox)
    app.component('StatsStrip', StatsStrip)
    app.component('RegisterButton', RegisterButton)
  },
}
