"""JWT工具函数"""
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from jose import JWTError, jwt

from config import get_config


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """
    创建JWT访问令牌
    
    Args:
        data: 要编码的数据字典
        expires_delta: 过期时间增量，如果为None则使用配置中的默认值
        
    Returns:
        JWT token字符串
    """
    config = get_config()
    to_encode = data.copy()
    
    # 设置过期时间
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=config.jwt.access_token_expire_minutes
        )
    
    to_encode.update({"exp": expire})
    
    # 编码JWT
    encoded_jwt = jwt.encode(
        to_encode,
        config.jwt.secret_key,
        algorithm=config.jwt.algorithm
    )
    
    return encoded_jwt


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """
    解码并验证JWT访问令牌
    
    Args:
        token: JWT token字符串
        
    Returns:
        解码后的payload字典，如果token无效则返回None
    """
    try:
        config = get_config()
        payload = jwt.decode(
            token,
            config.jwt.secret_key,
            algorithms=[config.jwt.algorithm]
        )
        return payload
    except JWTError:
        return None
