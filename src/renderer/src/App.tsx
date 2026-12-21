import { saveEditor } from './stores/save-editor'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Archive, ArrowRight, Clapperboard, Film, MonitorPlay, Moon, Plus, Settings2, Sun } from 'lucide-react'
import type { ProjectDto, ProjectSummaryDto } from '../../shared/types/electron-api'
import { AiSettings } from './components/ai/AiSettings'
import { EditorWorkspace } from './components/editor/EditorWorkspace'
import { unwrapIpc } from './lib/ipc'
import { useEditorStore } from './stores/editor-store'

import {topics,preset,standardLook} from '../../remotion/scenes/atelier'
import {AtelierSlide} from '../../remotion/scenes/AtelierSlide'

function App(): JSX.Element {
  const [pingStatus, setPingStatus] = useState('vérification…')
  const [appInfo, setAppInfo] = useState('chargement…')
  const [theme, setTheme] = useState('system')
  const [reduceMotion, setReduceMotion] = useState(false)
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [homeView, setHomeView] = useState<'home' | 'projects' | 'settings'>('home')
  const [projectQuery, setProjectQuery] = useState('')
  const [activeProject, setActiveProject] = useState<ProjectDto | null>(null)
  const [creatingProject, setCreatingProject] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [createStep, setCreateStep] = useState(1)
  const createDialog = useRef<HTMLDialogElement>(null)
  const [formTitre, setFormTitre] = useState('')
  const [formType, setFormType] = useState('')
  const [formObjectif, setFormObjectif] = useState('')
  const [formPublic, setFormPublic] = useState('')
  const [formLangue, setFormLangue] = useState('fr')
  const [formError, setFormError] = useState<string | null>(null)
  const [sample, choose] = useState(() => {
    const saved = Number(localStorage.getItem('scpt:topic') ?? 16)
    return Number.isInteger(saved) && topics[saved] ? saved : 0
  })
  const [position, seek] = useState(60)
  const [starter, startWith] = useState<number>()
  const [launch, setLaunch] = useState<number>()
  function begin(id?:number) {
    startWith(id)
    const topic = id === undefined ? undefined : topics[id]
    setFormTitre(topic?.[0] ?? '')
    setFormType(topic?.[1] ?? '')
    setFormObjectif(topic?.[3] ?? '')
    setFormPublic('')
    setShowCreateForm(true)
  }

  useEffect(() => {
    const dialog = createDialog.current
    if (showCreateForm && dialog && !dialog.open) {
      setCreateStep(1)
      setFormError(null)
      dialog.showModal()
    }
    if (!showCreateForm && dialog?.open) dialog.close()
  }, [showCreateForm, activeProject])

  const setProjectId = useEditorStore((state) => state.setProjectId)
  const setScenes = useEditorStore((state) => state.setScenes)
  const selectScene = useEditorStore((state) => state.selectScene)
  const resetEditor = useEditorStore((state) => state.resetEditor)

  const loadProjects = useCallback(async (): Promise<void> => {
    const api = window.electronAPI
    if (!api) return
    setProjectsLoading(true)
    try {
      setProjects(unwrapIpc(await api.projectsListRecent()))
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Impossible de charger les projets')
    } finally {
      setProjectsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function init(): Promise<void> {
      const api = window.electronAPI
      if (!api) {
        if (!cancelled) setPingStatus('service indisponible')
        return
      }

      try {
        const pong = unwrapIpc(await api.systemPing())
        if (!cancelled) setPingStatus(pong.message === 'pong' ? 'connecté' : 'service indisponible')
      } catch {
        if (!cancelled) setPingStatus('service indisponible')
      }

      try {
        const info = unwrapIpc(await api.systemGetAppInfo())
        if (!cancelled) setAppInfo(`${info.name} v${info.version}`)
      } catch {
        if (!cancelled) setAppInfo('indisponible')
      }

      try {
        const themePref = unwrapIpc(await api.preferencesGet('theme'))
        const reduceMotionPref = unwrapIpc(await api.preferencesGet('reduceMotion'))
        if (!cancelled) {
          setTheme(String(themePref.value))
          setReduceMotion(Boolean(reduceMotionPref.value))
        }
      } catch {
        // Keep local defaults.
      }

      if (!cancelled) await loadProjects()
    }

    void init()
    return () => {
      cancelled = true
    }
  }, [loadProjects])


  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.reduceMotion = reduceMotion ? 'true' : 'false'
  }, [reduceMotion, theme])

  async function handleReduceMotionChange(value: boolean): Promise<void> {
    const api = window.electronAPI
    if (!api) return
    try {
      unwrapIpc(await api.preferencesSet({ reduceMotion: value }))
      setReduceMotion(value)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Préférence impossible à enregistrer')
    }
  }

  async function handleThemeChange(newTheme: string): Promise<void> {
    const api = window.electronAPI
    if (!api) return
    try {
      unwrapIpc(await api.preferencesSet({ theme: newTheme }))
      setTheme(newTheme)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Préférence impossible à enregistrer')
    }
  }

  async function openProject(projectId: string, initial?:number): Promise<void> {
    const api = window.electronAPI
    if (!api) return
    setFormError(null)

    try {
      const project = unwrapIpc(await api.projectsOpen(projectId))
      try {
        const scenes = unwrapIpc(await api.scenesLoadSequence(projectId))
        setProjectId(projectId)
        setScenes(scenes)
        selectScene(scenes[0]?.id ?? null)
        setLaunch(initial)
        setActiveProject(project)
      } catch (error) {
        await api.projectsClose(projectId)
        throw error
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erreur ouverture')
    }
  }

  async function handleCreateProject(): Promise<void> {
    const api = window.electronAPI
    if (!api || creatingProject) return
    setCreatingProject(true)
    setFormError(null)

    try {
      const created = unwrapIpc(await api.projectsCreate({
        titre: formTitre,
        type: formType,
        objectif: formObjectif,
        publicCible: formPublic,
        langueSource: formLangue
      }))
      setShowCreateForm(false)
      setFormTitre('')
      setFormType('')
      setFormObjectif('')
      setFormPublic('')
      await loadProjects()
      await openProject(created.id,starter)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erreur de création')
    } finally {
      setCreatingProject(false)
    }
  }

  async function handleArchive(projectId: string): Promise<void> {
    const api = window.electronAPI
    if (!api) return
    try {
      unwrapIpc(await api.projectsArchive(projectId))
      await loadProjects()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Archivage impossible')
    }
  }

  async function handleRestore(projectId: string): Promise<void> {
    const api = window.electronAPI
    if (!api) return
    try {
      unwrapIpc(await api.projectsRestore(projectId))
      await loadProjects()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Restauration impossible')
    }
  }

  async function closeEditor(createAfter = false): Promise<void> {
    const api = window.electronAPI
    if (!api || !activeProject) return
    setFormError(null)
    try {
      await saveEditor()
      unwrapIpc(await api.projectsClose(activeProject.id))
      resetEditor()
      setActiveProject(null)
      setHomeView('projects')
      setProjectQuery('')
      await loadProjects()
      if (createAfter) begin()
    } catch (error) {
      useEditorStore.getState().setError(error instanceof Error ? error.message : 'Fermeture du projet impossible')
    }
  }

  useEffect(() => {
    return window.electronAPI?.onMenuCommand?.((command) => {
      if (document.querySelector('dialog[open]')) return
      if (command === 'save' && activeProject) {
        void saveEditor().catch((error) => useEditorStore.getState().setError(error instanceof Error ? error.message : 'Sauvegarde impossible'))
      } else if (command === 'projects') {
        setHomeView('projects')
        setProjectQuery('')
        if (activeProject) void closeEditor()
        else void loadProjects()
      } else if (command === 'new-project') {
        if (activeProject) {
          void closeEditor(true)
        } else begin()
      }
    })
  })

  if (activeProject) {
    return (
      <EditorWorkspace
        project={activeProject}
        initial={launch}
        reduceMotion={reduceMotion}
        onClose={() => closeEditor()}
        onRestored={async (error) => {
          // The main process has already closed this session. Never write the old scenes back.
          resetEditor()
          setActiveProject(null)
          setHomeView('projects')
          setProjectQuery('')
          await loadProjects()
          setFormError(error ?? null)
        }}
        onSave={async () => {
          try { await saveEditor() } catch (error) {
            useEditorStore.getState().setError(error instanceof Error ? error.message : 'Sauvegarde impossible')
          }
        }}
      />
    )
  }

  const visibleProjects = projects.filter((project) => [project.titre, project.type].some((value) => value.toLocaleLowerCase().includes(projectQuery.trim().toLocaleLowerCase())))
  return (
    <div className="home-shell">
      <header className="home-topbar">
        <div className="app-wordmark">
          <span className="app-mark"><img src="./scpt-icon.png" alt="" aria-hidden="true" /></span>
          <span><strong>SCPT</strong><small>Studio de Création Pédagogique et Technique</small></span>
        </div>
        <nav className="home-navigation" aria-label="Navigation principale"><button aria-current={homeView === 'home' ? 'page' : undefined} onClick={() => {setHomeView('home');setProjectQuery('')}}>Accueil</button><button aria-current={homeView === 'projects' ? 'page' : undefined} onClick={() => { setHomeView('projects'); setProjectQuery(''); void loadProjects() }}>Mes projets</button></nav>
        <div className="home-topbar-actions">
          <button className="btn btn-sm" onClick={() => void window.electronAPI?.systemResetView?.()} title="Quitter le plein écran et rétablir le zoom">Taille normale</button>
          <span className={`system-pill ${pingStatus === 'connecté' ? 'online' : ''}`}><span className="system-dot" /> Local · {pingStatus}</span>
          <button className="btn btn-sm" aria-pressed={homeView==='settings'} onClick={() => setHomeView('settings')}><Settings2 size={17} /> Préférences</button>
        </div>
      </header>

      <main className="home-main">
        {formError && <p className="error-msg" role="alert">{formError}</p>}
        {homeView==='home' && <section className="launchpad">
          <div className="launch-copy">
            <span>VOLCANO TECH &nbsp; / &nbsp; STUDIO VIDÉO</span>
            <h1>Quel cours préparez-vous ?</h1>
            <button className="btn btn-primary btn-lg" onClick={()=>begin()}><Plus size={18}/> Nouveau projet</button>
            <div className="model-choice">
              <label htmlFor="demo">Ou partez d’un atelier · {topics.length} modèles</label>
              <select id="demo" value={sample} onChange={event=>{
                const id=Number(event.target.value)
                choose(id);seek(60);localStorage.setItem('scpt:topic',String(id))
              }}>
                {topics.map(([name,group],i)=><option key={i} value={i}>{group} · {name}</option>)}
              </select>
              <button onClick={()=>begin(sample)}>Utiliser ce modèle <ArrowRight size={16}/></button>
            </div>
          </div>
          <div className="launch-preview">
            <AtelierSlide lab={{...preset(sample),look:{...standardLook,brand:localStorage.getItem('scpt:signature')??standardLook.brand}}} p={position/100} reduced={reduceMotion}/>
            <label>Explorer la scène<input aria-label="Parcourir la scène" type="range" value={position} onChange={event=>seek(Number(event.target.value))}/><output>{position} %</output></label>
          </div>
        </section>}
        <section className="home-grid projects-view">
          <div className="projects-card" id="projects" hidden={homeView==='settings'&&!showCreateForm || homeView==='home'&&!projects.length&&!showCreateForm}>
            <div className="section-heading">
              <div><span className="section-kicker">ESPACE DE TRAVAIL</span><h2>{homeView === 'projects' ? 'Mes projets' : 'Projets récents'}</h2></div>
              {homeView==='projects'?<button className="btn btn-primary" onClick={()=>begin()}><Plus size={16}/> Nouveau projet</button>:<button className="btn" onClick={()=>setHomeView('projects')}>Voir tout <ArrowRight size={15}/></button>}
            </div>

            <dialog ref={createDialog} className="project-wizard" aria-labelledby="wizard-title" onCancel={(event) => { if (creatingProject) event.preventDefault(); else setShowCreateForm(false) }}>
              <form onSubmit={(event) => { event.preventDefault(); if (createStep === 1) setCreateStep(2); else void handleCreateProject() }}>
                <div className="wizard-header"><span className="section-kicker">NOUVEAU PROJET · ÉTAPE {createStep}/2</span><h2 id="wizard-title">{createStep === 1 ? 'Donnons un nom à votre vidéo' : 'À qui s’adresse votre vidéo ?'}</h2><p>{starter!==undefined?'Modèle · '+topics[starter][0]+' — adaptez les champs, puis personnalisez la scène dans l’atelier.':createStep === 1 ? 'Choisissez un titre et un type de production.' : 'Précisez son objectif, son public et sa langue.'}</p></div>
                {formError && <p role="alert" className="error-msg">{formError}</p>}
                <div className="wizard-progress"><span className="active">1 · Identité</span><span className={createStep === 2 ? 'active' : ''}>2 · Pédagogie</span></div>
                {createStep === 1 ? <div className="form-grid">
                  <label className="span-2"><span>Titre du projet</span><input autoFocus placeholder="Ex. Comprendre les logarithmes" value={formTitre} onChange={(event) => setFormTitre(event.target.value)} className="form-input" required /></label>
                  <label className="span-2"><span>Type de vidéo</span><input list="project-types" placeholder="Cours, démonstration, publicité…" value={formType} onChange={(event) => setFormType(event.target.value)} className="form-input" required /><datalist id="project-types"><option value="Cours pédagogique"/><option value="Démonstration"/><option value="Exercice corrigé"/><option value="Présentation"/></datalist></label>
                </div> : <div className="form-grid">
                  <label className="span-2"><span>Objectif</span><textarea autoFocus placeholder="Quel résultat voulez-vous obtenir ?" value={formObjectif} onChange={(event) => setFormObjectif(event.target.value)} className="form-input" rows={3} required /></label>
                  <label><span>Public cible</span><input placeholder="Ex. Élèves de 4e secondaire" value={formPublic} onChange={(event) => setFormPublic(event.target.value)} className="form-input" required /></label>
                  <label><span>Langue source</span><input placeholder="fr" value={formLangue} onChange={(event) => setFormLangue(event.target.value)} className="form-input" maxLength={10} required /></label>
                </div>}
                <div className="form-actions wizard-actions"><button type="button" className="btn btn-ghost" disabled={creatingProject} onClick={() => setShowCreateForm(false)}>Annuler</button>{createStep === 2 && <button type="button" className="btn" onClick={() => setCreateStep(1)} disabled={creatingProject}>Précédent</button>}<button type="submit" disabled={creatingProject} className="btn btn-primary">{createStep === 1 ? 'Continuer' : 'Créer et ouvrir'} <ArrowRight size={16}/></button></div>
              </form>
            </dialog>


            <div className="project-search" hidden={homeView==='home'}><label htmlFor="project-query">Rechercher un projet</label><input id="project-query" className="form-input" type="search" placeholder="Rechercher par titre ou type…" value={projectQuery} onChange={(event) => setProjectQuery(event.target.value)} /><span aria-live="polite">{visibleProjects.length} projet{visibleProjects.length !== 1 ? 's' : ''}</span></div>
            {!projectsLoading && projects.length > 0 && visibleProjects.length === 0 && <p className="panel-empty">Aucun projet ne correspond à votre recherche.</p>}
            {projectsLoading && <div className="project-skeletons"><i /><i /><i /></div>}
            {!projectsLoading && projects.length === 0 && (
              <div className="empty-state"><span className="empty-illustration"><Clapperboard size={28} /></span><strong>Votre premier projet commence ici.</strong><p>Créez une production pédagogique, technique, institutionnelle ou promotionnelle.</p><button className="btn btn-primary" onClick={() => begin()}><Plus size={16} /> Créer mon premier projet</button></div>
            )}
            <ul className="project-list premium-project-list">
              {(homeView==='home'?visibleProjects.slice(0,3):visibleProjects).map((project) => (
                <li key={project.id} className={`project-item ${project.isArchived ? 'archived' : ''}`}>
                  <div className="project-thumbnail"><Film size={20} /></div>
                  <div className="project-info"><strong>{project.titre}</strong><span className="project-meta">{project.type} · {project.statut}</span><span className="project-date">Modifié le {new Date(project.updatedAt).toLocaleDateString()}</span></div>
                  <div className="project-actions">
                    {!project.isArchived ? <><button className="btn btn-sm btn-primary-soft" onClick={() => void openProject(project.id)}>Ouvrir <ArrowRight size={14} /></button><button className="topbar-icon" title="Archiver" onClick={() => void handleArchive(project.id)}><Archive size={15} /></button></> : <button className="btn btn-sm btn-restore" onClick={() => void handleRestore(project.id)}>Restaurer</button>}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {homeView === 'settings' && <aside className="settings-card" id="preferences">
            <div className="section-heading compact"><div><span className="section-kicker">CONFORT</span><h2>Préférences</h2></div></div>
            <div className="setting-group"><span>Apparence</span><div className="theme-switcher">
              <button className={theme === 'light' ? 'active' : ''} onClick={() => void handleThemeChange('light')} title="Thème clair"><Sun size={16} /> Clair</button>
              <button className={theme === 'dark' ? 'active' : ''} onClick={() => void handleThemeChange('dark')} title="Thème sombre"><Moon size={16} /> Sombre</button>
              <button className={theme === 'system' ? 'active' : ''} onClick={() => void handleThemeChange('system')} title="Thème système">Auto</button>
            </div></div>
            <label className="setting-toggle"><span><strong>Réduire les animations</strong><small>Améliore le confort visuel.</small></span><input type="checkbox" checked={reduceMotion} onChange={(event) => void handleReduceMotionChange(event.target.checked)} /></label>
            <AiSettings />
            <div className="system-card"><span className="system-card-icon"><MonitorPlay size={18} /></span><div><strong>{pingStatus === 'connecté' ? 'SCPT est prêt' : 'État du studio'}</strong><small>{appInfo}</small></div><span className={`health-dot ${pingStatus === 'connecté' ? 'ok' : ''}`} /></div>
          </aside>}
        </section>
      </main>
    </div>
  )
}

export default App
