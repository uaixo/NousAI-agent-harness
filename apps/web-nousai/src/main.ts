/**
 * NousAI web application entry: thin bootstrap over the shell library,
 * identical to the stock apps/web entry — the NousAI identity lives in this
 * app's index.html, public assets, and the vite-level boot wordmark swap; the
 * brand marks come from the dsh-client-ui-nousai-brand Client row.
 */
import { AppWebEntry } from '@deepseek-ai/dsh-client-web'

const el = document.getElementById('root')
if (el === null) throw /* plain-error: a broken page, as in apps/web */ new Error('web app: missing #root')
void new AppWebEntry(el).run()
