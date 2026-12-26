import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/locales'

export default function NotFound() {
    const navigate = useNavigate()
    const { t } = useTranslation()

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'background.default',
            }}
        >
            <Stack spacing={2} sx={{ alignItems: 'center' }}>
                <Typography variant="h2" color="white" sx={{ fontWeight: 700 }}>
                    404
                </Typography>
                <Button onClick={() => void navigate('/')}>{t('home.backHome')}</Button>
            </Stack>
        </Box>
    )
}
