'use client'

import { useEffect, useState } from 'react'
import type { CmsContent, SocialPostItem } from '../../../../lib/cms-types'
import {
  firstFieldErrorMessage,
  focusValidationField,
  generateUniqueKey,
  validateSocialPost,
  type ValidationFocusRequest,
} from '../../../../lib/cms-validation'
import { studioMediaUrl } from '../../../../lib/supabase/media'
import EditorDrawer from '../EditorDrawer'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EditIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
} from '../AdminIcons'

type MediaRequest = {
  acceptVideo?: boolean
  currentUrl?: string
  onSelect: (url: string) => void
}

type SocialEditorProps = {
  content: CmsContent
  onChange: (next: CmsContent) => void
  onPickMedia: (req: MediaRequest) => void
  onRequestDelete: (label: string, onConfirm: () => void, confirmLabel?: string) => void
  showValidation?: boolean
  validationFocus?: ValidationFocusRequest | null
}

export function SocialEditor({
  content,
  onChange,
  onPickMedia,
  onRequestDelete,
  showValidation = false,
  validationFocus = null,
}: SocialEditorProps) {
  const [search, setSearch] = useState('')
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [drawerSubmitted, setDrawerSubmitted] = useState(false)
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})
  const posts = content.socialGallery

  useEffect(() => {
    if (!validationFocus || validationFocus.issue.section !== 'social') return
    const { itemIndex, fieldId } = validationFocus.issue
    if (typeof itemIndex === 'number' && itemIndex >= 0 && itemIndex < posts.length) {
      setSearch('')
      setEditingIndex(itemIndex)
      setDrawerSubmitted(true)
      setTouchedFields({})
      return focusValidationField(fieldId, 3)
    }
    return undefined
  }, [validationFocus, posts.length])

  const indexedPosts = posts.map((post, index) => ({ post, index }))
  const filtered = indexedPosts.filter(({ post }) => {
    if (!search.trim()) return true
    const needle = search.trim().toLowerCase()
    return (
      post.shortcode.toLowerCase().includes(needle) ||
      post.caption.toLowerCase().includes(needle) ||
      post.alt.toLowerCase().includes(needle)
    )
  })

  const editingPost = editingIndex !== null ? posts[editingIndex] ?? null : null
  const postErrors =
    editingPost && editingIndex !== null ? validateSocialPost(editingPost, posts, editingIndex) : {}

  function openSocialDrawer(index: number | null) {
    setEditingIndex(index)
    setDrawerSubmitted(false)
    setTouchedFields({})
  }

  function validateSocialDrawer(): boolean {
    if (Object.keys(postErrors).length > 0) {
      setDrawerSubmitted(true)
      return false
    }
    setDrawerSubmitted(false)
    return true
  }

  function fieldError(field: string): string | undefined {
    if (!drawerSubmitted && !showValidation && !touchedFields[field]) return undefined
    return postErrors[field]
  }

  function updatePost(index: number, patch: Partial<SocialPostItem>) {
    const next = [...posts]
    next[index] = { ...next[index], ...patch }
    onChange({ ...content, socialGallery: next })
  }

  function addPost() {
    const shortcode = generateUniqueKey('NP', posts.map(item => item.shortcode), 6).replace('-', '')
    const created: SocialPostItem = {
      shortcode,
      image: studioMediaUrl('social/DQd7UgJk8ea.webp'),
      alt: 'Dokumentasi produksi North Production',
      caption: 'Keterangan postingan Instagram baru.',
    }
    const next = [created, ...posts]
    setSearch('')
    onChange({ ...content, socialGallery: next })
    openSocialDrawer(0)
  }

  function movePost(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= posts.length) return
    const next = [...posts]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    onChange({ ...content, socialGallery: next })
    if (editingIndex === index) {
      setEditingIndex(target)
    } else if (editingIndex === target) {
      setEditingIndex(index)
    }
  }

  return (
    <section className="np-admin-panel" aria-labelledby="social-editor-heading">
      <div className="np-admin-panel-header">
        <div>
          <h2 id="social-editor-heading">Galeri Instagram (@NORTH.PRODUCTION)</h2>
          <p>Daftar postingan foto dan video reel yang tampil pada track Instagram beranda.</p>
        </div>
        <button type="button" className="np-admin-btn-primary" onClick={addPost}>
          <PlusIcon />
          <span>Tambah Postingan</span>
        </button>
      </div>

      <div className="np-admin-toolbar">
        <div className="np-admin-search-wrap">
          <label htmlFor="social-search" className="sr-only">
            Cari shortcode atau caption Instagram
          </label>
          <input
            id="social-search"
            type="search"
            className="np-admin-input"
            placeholder="Cari shortcode atau caption..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>
        <p className="np-admin-field-hint">
          Menampilkan {filtered.length} dari {posts.length} postingan
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="np-admin-state-box">
          <h3>Belum ada postingan galeri sosial</h3>
          <p>Tambahkan foto atau video reel dari akun Instagram North Production.</p>
          <button type="button" className="np-admin-btn-primary" onClick={addPost}>
            Tambah Postingan Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="np-admin-state-box">
          <h3>Postingan tidak ditemukan</h3>
          <p>Tidak ada postingan yang sesuai dengan pencarian &quot;{search.trim()}&quot;.</p>
          <button type="button" className="np-admin-btn-secondary" onClick={() => setSearch('')}>
            Reset Pencarian
          </button>
        </div>
      ) : (
        <div className="np-adm-table-wrap">
          <table className="np-adm-table">
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Postingan &amp; Caption</th>
                <th scope="col">Format</th>
                <th scope="col" className="np-adm-col-actions">Urutan &amp; Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ post, index }) => (
                <tr key={`${post.shortcode}-${index}`} className={editingIndex === index ? 'is-editing' : undefined}>
                  <td className="np-adm-col-num">{String(index + 1).padStart(2, '0')}</td>
                  <td>
                    <div className="np-adm-media-cell">
                      <div className="np-adm-row-thumb">
                        {post.image ? (
                          <img src={post.image} alt={post.alt || post.caption} width={136} height={96} />
                        ) : (
                          <span>Kosong</span>
                        )}
                      </div>
                      <div className="np-adm-cell-copy">
                        <p className="np-adm-cell-title">{post.shortcode || 'Tanpa shortcode'}</p>
                        <p className="np-adm-cell-sub">{post.caption || 'Tanpa caption'}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`np-adm-chip${post.video ? ' is-dark' : ''}`}>
                      {post.video ? 'Video Reel' : 'Foto'}
                    </span>
                  </td>
                  <td className="np-adm-col-actions">
                    <div className="np-adm-action-group">
                      <button
                        type="button"
                        className="np-adm-table-btn"
                        disabled={index === 0}
                        aria-label={`Naikkan urutan ${post.shortcode || index + 1}`}
                        onClick={() => movePost(index, -1)}
                      >
                        <ArrowUpIcon />
                      </button>
                      <button
                        type="button"
                        className="np-adm-table-btn"
                        disabled={index === posts.length - 1}
                        aria-label={`Turunkan urutan ${post.shortcode || index + 1}`}
                        onClick={() => movePost(index, 1)}
                      >
                        <ArrowDownIcon />
                      </button>
                      <button
                        type="button"
                        className="np-adm-table-btn is-edit"
                        aria-label={`Edit postingan ${post.shortcode || index + 1}`}
                        onClick={() => openSocialDrawer(index)}
                      >
                        <EditIcon />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="np-adm-table-btn is-danger"
                        aria-label={`Hapus ${post.shortcode || index + 1}`}
                        onClick={() =>
                          onRequestDelete(
                            `Hapus postingan "${post.shortcode.trim() || `#${String(index + 1).padStart(2, '0')}`}" dari galeri?`,
                            () => {
                              if (editingIndex === index) openSocialDrawer(null)
                              else if (editingIndex !== null && editingIndex > index) {
                                setEditingIndex(editingIndex - 1)
                              }
                              onChange({
                                ...content,
                                socialGallery: posts.filter((_, idx) => idx !== index),
                              })
                            },
                            'Hapus Postingan',
                          )
                        }
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EditorDrawer
        isOpen={editingPost !== null}
        codeLabel={
          editingPost && editingIndex !== null
            ? `INSTAGRAM · #${String(editingIndex + 1).padStart(2, '0')}`
            : ''
        }
        title={editingPost?.shortcode.trim() || 'Sunting Postingan'}
        onClose={() => openSocialDrawer(null)}
        onValidate={validateSocialDrawer}
        validationMessage={drawerSubmitted ? firstFieldErrorMessage(postErrors) : null}
        hasPrev={editingIndex !== null && editingIndex > 0}
        hasNext={editingIndex !== null && editingIndex < posts.length - 1}
        onPrev={() => editingIndex !== null && openSocialDrawer(Math.max(0, editingIndex - 1))}
        onNext={() => editingIndex !== null && openSocialDrawer(Math.min(posts.length - 1, editingIndex + 1))}
      >
        {editingPost && editingIndex !== null && (
          <>
            <div className="np-adm-live-preview" aria-label="Pratinjau postingan Instagram">
              <div className="np-adm-live-preview-media">
                {editingPost.video ? (
                  <video src={editingPost.video} poster={editingPost.image} muted playsInline controls preload="metadata" />
                ) : editingPost.image ? (
                  <img src={editingPost.image} alt={editingPost.alt || editingPost.caption} width={256} height={192} />
                ) : (
                  <span className="np-adm-media-empty">Belum ada media</span>
                )}
              </div>
              <div className="np-adm-live-preview-meta">
                <span>@NORTH.PRODUCTION · {editingPost.video ? 'VIDEO REEL' : 'FOTO'}</span>
                <strong>{editingPost.shortcode || 'Shortcode'}</strong>
                <p>{editingPost.caption || 'Belum ada caption.'}</p>
              </div>
            </div>

            <div className="np-admin-field">
              <label htmlFor="drawer-social-image">Poster / Gambar (.webp, .jpg) *</label>
              <input
                id="drawer-social-image"
                className="np-admin-input"
                value={editingPost.image}
                aria-invalid={Boolean(fieldError('image'))}
                aria-describedby={fieldError('image') ? 'drawer-social-image-error' : undefined}
                onChange={event => updatePost(editingIndex, { image: event.target.value })}
                onBlur={() => setTouchedFields(prev => ({ ...prev, image: true }))}
              />
              {fieldError('image') && (
                <p id="drawer-social-image-error" className="np-admin-field-error">
                  {fieldError('image')}
                </p>
              )}
              <div className="np-admin-media-actions">
                <button
                  type="button"
                  className="np-admin-btn-secondary"
                  onClick={() =>
                    onPickMedia({
                      acceptVideo: false,
                      currentUrl: editingPost.image,
                      onSelect: url => updatePost(editingIndex, { image: url }),
                    })
                  }
                >
                  <ImageIcon />
                  <span>Pilih Gambar</span>
                </button>
              </div>
            </div>

            <div className="np-admin-field">
              <label htmlFor="drawer-social-video">Video MP4/WEBM (opsional)</label>
              <input
                id="drawer-social-video"
                className="np-admin-input"
                value={editingPost.video ?? ''}
                placeholder="Kosongkan jika postingan foto"
                onChange={event =>
                  updatePost(editingIndex, {
                    video: event.target.value === '' ? undefined : event.target.value,
                  })
                }
              />
              <div className="np-admin-media-actions">
                <button
                  type="button"
                  className="np-admin-btn-secondary"
                  onClick={() =>
                    onPickMedia({
                      acceptVideo: true,
                      currentUrl: editingPost.video,
                      onSelect: url => updatePost(editingIndex, { video: url }),
                    })
                  }
                >
                  <ImageIcon />
                  <span>Pilih / Unggah Video</span>
                </button>
                {editingPost.video && (
                  <button
                    type="button"
                    className="np-admin-btn-danger"
                    onClick={() => updatePost(editingIndex, { video: undefined })}
                  >
                    Lepas Video
                  </button>
                )}
              </div>
            </div>

            <div className="np-admin-grid-2">
              <div className="np-admin-field">
                <label htmlFor="drawer-social-shortcode">Shortcode Instagram *</label>
                <input
                  id="drawer-social-shortcode"
                  className="np-admin-input"
                  value={editingPost.shortcode}
                  aria-invalid={Boolean(fieldError('shortcode'))}
                  aria-describedby={fieldError('shortcode') ? 'drawer-social-shortcode-error' : undefined}
                  onChange={event => updatePost(editingIndex, { shortcode: event.target.value })}
                  onBlur={() => setTouchedFields(prev => ({ ...prev, shortcode: true }))}
                />
                {fieldError('shortcode') && (
                  <p id="drawer-social-shortcode-error" className="np-admin-field-error">
                    {fieldError('shortcode')}
                  </p>
                )}
              </div>
              <div className="np-admin-field">
                <label htmlFor="drawer-social-alt">Teks alternatif (alt) *</label>
                <input
                  id="drawer-social-alt"
                  className="np-admin-input"
                  value={editingPost.alt}
                  aria-invalid={Boolean(fieldError('alt'))}
                  aria-describedby={fieldError('alt') ? 'drawer-social-alt-error' : undefined}
                  onChange={event => updatePost(editingIndex, { alt: event.target.value })}
                  onBlur={() => setTouchedFields(prev => ({ ...prev, alt: true }))}
                />
                {fieldError('alt') && (
                  <p id="drawer-social-alt-error" className="np-admin-field-error">
                    {fieldError('alt')}
                  </p>
                )}
              </div>
            </div>

            <div className="np-admin-field">
              <label htmlFor="drawer-social-caption">Caption postingan *</label>
              <textarea
                id="drawer-social-caption"
                className="np-admin-textarea"
                value={editingPost.caption}
                aria-invalid={Boolean(fieldError('caption'))}
                aria-describedby={fieldError('caption') ? 'drawer-social-caption-error' : undefined}
                onChange={event => updatePost(editingIndex, { caption: event.target.value })}
                onBlur={() => setTouchedFields(prev => ({ ...prev, caption: true }))}
              />
              {fieldError('caption') && (
                <p id="drawer-social-caption-error" className="np-admin-field-error">
                  {fieldError('caption')}
                </p>
              )}
            </div>
          </>
        )}
      </EditorDrawer>
    </section>
  )
}
