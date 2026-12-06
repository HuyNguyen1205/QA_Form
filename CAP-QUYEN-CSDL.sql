-- QA Form (tab qa_form) - chay 1 lan tren Server 2, ket noi CSDL qa_db bang tai khoan quan tri (postgres). An toan khi chay lai.
-- Chi can khi log dich vu bao "permission denied" luc tao schema. Ung dung tu tao bang (schema.js) bang tai khoan qa_rw.
GRANT CONNECT, CREATE ON DATABASE qa_db TO qa_rw;
CREATE SCHEMA IF NOT EXISTS qa_form AUTHORIZATION qa_rw;
