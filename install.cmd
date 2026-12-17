@echo off
setlocal
cd /d "%~dp0"
if not defined DSH_HOME set "DSH_HOME=%USERPROFILE%\.dsh"
set "NODE=%DSH_HOME%\dsh-runtimes\dsh-primary-runtime\dependencies\node\node.exe"
if not exist "%NODE%" set "NODE=%DSH_HOME%\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" setup.cjs %*
pause
