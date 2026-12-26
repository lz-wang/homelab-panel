import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PanelDocument } from '@/api/panel'
import { defaultPanelConfig, sanitizePanelConfig } from '@/store/panel'
import type { ItemIconGroup, ItemInfo } from '@/types/panel'

const apiMock = vi.hoisted(() => {
    const state: {
        panel: PanelDocument
        nextGroupId: number
        nextItemId: number
    } = {
        panel: {
            siteName: 'Homelab Panel',
            config: {},
            searchEngine: {},
            groups: [],
            items: [],
        },
        nextGroupId: 1,
        nextItemId: 1,
    }

    return {
        state,
        getPanel: vi.fn<typeof import('@/api/panel').getPanel>(async () => ({
            code: 0,
            msg: 'OK',
            data: state.panel,
        })),
        savePanel: vi.fn<typeof import('@/api/panel').savePanel>(async (doc: PanelDocument) => {
            const groups = doc.groups.map((group: ItemIconGroup) => ({
                ...group,
                id: group.id ?? state.nextGroupId++,
            }))
            const groupIds = new Set(groups.map(group => group.id))

            const items = doc.items.map((item: ItemInfo) => ({
                ...item,
                id: item.id ?? state.nextItemId++,
            }))

            if (items.some(item => !item.itemIconGroupId || !groupIds.has(item.itemIconGroupId))) {
                // 与真实 savePanel 一致：失败分支的 data 以 null 充当 PanelDocument。
                return {
                    code: 409,
                    msg: 'item references unknown group',
                    data: null as unknown as PanelDocument,
                }
            }

            state.panel = {
                ...doc,
                groups,
                items,
            }

            return {
                code: 0,
                msg: 'OK',
                data: state.panel,
            }
        }),
    }
})

vi.mock('@/api/panel', () => ({
    getPanel: apiMock.getPanel,
    savePanel: apiMock.savePanel,
}))

describe('panel store', () => {
    beforeEach(async () => {
        const values = new Map<string, string>()
        const storage = {
            getItem: vi.fn<Storage['getItem']>((key: string) => values.get(key) ?? null),
            setItem: vi.fn<Storage['setItem']>((key: string, value: string) => {
                values.set(key, value)
            }),
            removeItem: vi.fn<Storage['removeItem']>((key: string) => {
                values.delete(key)
            }),
            clear: vi.fn<Storage['clear']>(() => {
                values.clear()
            }),
            key: vi.fn<Storage['key']>((index: number) => Array.from(values.keys())[index] ?? null),
            get length() {
                return values.size
            },
        }

        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            value: storage,
        })
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            value: storage,
        })

        apiMock.state.panel = {
            siteName: 'Homelab Panel',
            config: {},
            searchEngine: {},
            groups: [],
            items: [],
        }
        apiMock.state.nextGroupId = 1
        apiMock.state.nextItemId = 1
        apiMock.getPanel.mockClear()
        apiMock.savePanel.mockClear()

        const { usePanelStore, defaultPanelConfig } = await import('@/store/panel')
        usePanelStore.setState({
            siteName: 'Homelab Panel',
            panelConfig: defaultPanelConfig(),
            searchEngine: {},
            groups: [],
            items: [],
        })
    })

    it('can create the first group and add the first app from an empty panel', async () => {
        const { usePanelStore } = await import('@/store/panel')
        const store = usePanelStore.getState()

        const groupRes = await store.upsertGroup({
            title: '默认分组',
            sort: 1,
        })
        const groupId = usePanelStore.getState().groups[0]?.id

        expect(groupRes.code).toBe(0)
        expect(groupId).toBe(1)

        const itemRes = await usePanelStore.getState().upsertItem({
            itemIconGroupId: groupId,
            title: 'Example',
            url: 'https://example.com/',
            description: '',
            icon: {
                text: 'mdi:application-outline',
                backgroundColor: '#2a2a2a',
            },
        })

        expect(itemRes.code).toBe(0)
        expect(usePanelStore.getState().items).toMatchObject([
            {
                id: 1,
                itemIconGroupId: 1,
                title: 'Example',
            },
        ])
    })
})

describe('sanitizePanelConfig faviconSrc', () => {
    it('defaults to undefined', () => {
        expect(defaultPanelConfig().faviconSrc).toBeUndefined()
        expect(sanitizePanelConfig({}).faviconSrc).toBeUndefined()
    })

    it('keeps a valid favicon source', () => {
        expect(sanitizePanelConfig({ faviconSrc: '/uploads/a.png' }).faviconSrc).toBe(
            '/uploads/a.png',
        )
        expect(sanitizePanelConfig({ faviconSrc: 'https://e.com/i.ico' }).faviconSrc).toBe(
            'https://e.com/i.ico',
        )
    })

    it('treats empty / whitespace as undefined', () => {
        expect(sanitizePanelConfig({ faviconSrc: '' }).faviconSrc).toBeUndefined()
        expect(sanitizePanelConfig({ faviconSrc: '   ' }).faviconSrc).toBeUndefined()
    })

    it('rejects disallowed protocols and non-uploads root paths', () => {
        expect(
            sanitizePanelConfig({ faviconSrc: 'javascript:alert(1)' }).faviconSrc,
        ).toBeUndefined()
        expect(sanitizePanelConfig({ faviconSrc: '/evil.png' }).faviconSrc).toBeUndefined()
        expect(sanitizePanelConfig({ faviconSrc: 'file:///x' }).faviconSrc).toBeUndefined()
    })

    it('allows inline data:image/ icons', () => {
        expect(sanitizePanelConfig({ faviconSrc: 'data:image/png;base64,AAAA' }).faviconSrc).toBe(
            'data:image/png;base64,AAAA',
        )
    })
})
