import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { login } from '@/api/admin'
import { API_SUCCESS_CODE } from '@/api/apiResult'
import { useApiAction } from '@/hooks/useApiAction'
import { useTranslation } from '@/locales'
import { useAuthStore } from '@/store/auth'

export default function Login() {
    const navigate = useNavigate()
    const setToken = useAuthStore(s => s.setToken)
    const [password, setPassword] = useState('')
    const { loading, run } = useApiAction()
    const { t } = useTranslation()
    const passwordInputRef = useRef<HTMLInputElement>(null)

    // 登录页唯一入口是密码输入框：挂载后聚焦（等价 autoFocus，用 DOM 同步 effect 表达）。
    useEffect(() => {
        passwordInputRef.current?.focus()
    }, [])

    async function handleSubmit() {
        const res = await run(() => login(password), {
            successMessage: () => t('login.welcomeMessage'),
        })

        if (res?.code !== API_SUCCESS_CODE) return

        setToken(res.data.token)
        void navigate('/')
    }

    function handleBrowseOnly() {
        void navigate('/')
    }

    return (
        <Box
            sx={{
                width: '100%',
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'background.default',
                p: 2,
            }}
        >
            <Card sx={{ width: '100%', maxWidth: 420 }}>
                <CardContent>
                    <Stack spacing={3}>
                        <Typography variant="h5" sx={{ textAlign: 'center', fontWeight: 700 }}>
                            {t('common.appName')}
                        </Typography>
                        <TextField
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            placeholder={t('login.passwordPlaceholder')}
                            type="password"
                            fullWidth
                            inputRef={passwordInputRef}
                            onKeyDown={event => {
                                if (event.key === 'Enter') void handleSubmit()
                            }}
                            slotProps={{
                                input: {
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <LockOutlinedIcon />
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                        <Stack direction="row" spacing={2}>
                            <Button
                                sx={{ flex: 1 }}
                                loading={loading}
                                onClick={() => void handleSubmit()}
                            >
                                {t('login.loginButton')}
                            </Button>
                            <Button sx={{ flex: 1 }} color="success" onClick={handleBrowseOnly}>
                                {t('login.browseOnlyButton')}
                            </Button>
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>
        </Box>
    )
}
