import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type { ItemInfo } from '@/types/panel'

import { ItemIcon } from './ItemIcon'

interface Props {
    item: ItemInfo
    disableTouchTooltip?: boolean
    showDescription: boolean
    borderRadius?: number
    aspectRatio?: string
    defaultBackgroundColor?: string
}

export function AppIcon({
    item,
    disableTouchTooltip,
    showDescription,
    borderRadius = 16,
    aspectRatio,
    defaultBackgroundColor = '#2196F3',
}: Props) {
    const background = item.icon?.backgroundColor || defaultBackgroundColor
    const itemColor = item.icon?.color || '#FFFFFF'

    const stacked = aspectRatio === '16 / 9'
    const card = (
        <Box
            sx={{
                width: '100%',
                minHeight: stacked ? 104 : aspectRatio ? 64 : 70,
                flexDirection: stacked ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: stacked ? 'center' : 'flex-start',
                aspectRatio,
                display: 'flex',
                borderRadius: `${borderRadius}px`,
                overflow: 'hidden',
                bgcolor: background,
                cursor: 'pointer',
                transition: 'box-shadow .2s',
                '&:hover': {
                    boxShadow: '0 0 20px 10px rgba(0,0,0,0.2)',
                },
            }}
        >
            <Box
                sx={{
                    width: 56,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <ItemIcon itemIcon={item.icon} forceBackground="transparent" size={50} />
            </Box>
            <Box
                sx={{
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    color: itemColor,
                    width: stacked ? '100%' : undefined,
                    flex: stacked ? 'none' : 1,
                    pl: stacked ? 2 : 0,
                    pr: stacked ? 2 : 1.5,
                    textAlign: stacked ? 'center' : 'left',
                }}
            >
                <Box sx={{ width: '100%', minWidth: 0 }}>
                    <Typography noWrap variant="body1" sx={{ fontWeight: 700 }}>
                        {item.title}
                    </Typography>
                    {showDescription && item.description && (
                        <Typography noWrap component="div" variant="caption" sx={{ opacity: 0.85 }}>
                            {item.description}
                        </Typography>
                    )}
                </Box>
            </Box>
        </Box>
    )

    // 隐藏描述时，悬浮卡片用 Tooltip 展示描述。
    if (!showDescription && item.description) {
        return (
            <Tooltip
                disableTouchListener={disableTouchTooltip}
                title={item.description}
                placement="bottom"
                arrow
            >
                {card}
            </Tooltip>
        )
    }

    return card
}
