angular.module('autoparts')
  .controller('ForgotPasswordController', ['$scope', '$state', '$interval', '$http',
    function($scope, $state, $interval, $http) {
      $scope.step = 1;
      $scope.email = '';
      $scope.codeDigits = ['', '', '', '', '', ''];
      $scope.newPassword = '';
      $scope.loading = false;
      $scope.error = null;
      $scope.codeSent = false;
      $scope.timerSecs = 0;
      $scope.showPass = false;

      var timerInterval = null;

      // ── Шаг 1: Отправить код ──────────────────────────────────────────────
      $scope.sendCode = function() {
        if (!$scope.email) return;
        $scope.loading = true;
        $scope.error = null;

        $http.post('/api/v1/auth/forgot-password', { email: $scope.email })
          .then(function() {
            $scope.loading = false;
            $scope.step = 2;
            $scope.codeSent = false;
            $scope.codeDigits = ['', '', '', '', '', ''];
            $scope.startTimer();
            // Фокус на первую ячейку
            setTimeout(function() {
              var el = document.getElementById('code-0');
              if (el) el.focus();
            }, 100);
          })
          .catch(function(err) {
            $scope.loading = false;
            if (err.status === 404) {
              $scope.error = 'Аккаунт с таким email не найден. Проверьте адрес или зарегистрируйтесь.';
            } else {
              $scope.error = (err.data && err.data.detail) || 'Ошибка отправки. Попробуйте позже.';
            }
          });
      };

      // ── Таймер 2 минуты ───────────────────────────────────────────────────
      $scope.startTimer = function() {
        if (timerInterval) $interval.cancel(timerInterval);
        $scope.timerSecs = 120;
        timerInterval = $interval(function() {
          $scope.timerSecs--;
          if ($scope.timerSecs <= 0) $interval.cancel(timerInterval);
        }, 1000);
      };

      $scope.formatTimer = function() {
        var m = Math.floor($scope.timerSecs / 60);
        var s = $scope.timerSecs % 60;
        return m + ':' + (s < 10 ? '0' : '') + s;
      };

      // ── Повторная отправка ────────────────────────────────────────────────
      $scope.resendCode = function() {
        $scope.loading = true;
        $scope.codeSent = false;
        $scope.error = null;

        $http.post('/api/v1/auth/forgot-password', { email: $scope.email })
          .then(function() {
            $scope.loading = false;
            $scope.codeSent = true;
            $scope.codeDigits = ['', '', '', '', '', ''];
            $scope.startTimer();
            setTimeout(function() {
              var el = document.getElementById('code-0');
              if (el) el.focus();
            }, 100);
          })
          .catch(function(err) {
            $scope.loading = false;
            $scope.error = (err.data && err.data.detail) || 'Ошибка отправки. Попробуйте позже.';
          });
      };

      // ── 6-digit input ─────────────────────────────────────────────────────
      $scope.onDigit = function(index) {
        var val = $scope.codeDigits[index];
        $scope.codeDigits[index] = val ? val.replace(/\D/g, '').slice(-1) : '';
        if ($scope.codeDigits[index] && index < 5) {
          var next = document.getElementById('code-' + (index + 1));
          if (next) next.focus();
        }
        // Автоматически отправить если все 6 цифр введены
        if ($scope.getCode().length === 6) {
          $scope.highlightCode(true);
        }
      };

      $scope.onKeyDown = function($event, index) {
        if ($event.key === 'Backspace' && !$scope.codeDigits[index] && index > 0) {
          var prev = document.getElementById('code-' + (index - 1));
          if (prev) { prev.focus(); $scope.codeDigits[index - 1] = ''; }
        }
        // Вставка (Ctrl+V)
        if ($event.key === 'v' && ($event.ctrlKey || $event.metaKey)) {
          setTimeout(function() {
            $scope.$apply(function() {
              var allInput = $scope.codeDigits.join('');
              if (allInput.length > 6) {
                var digits = allInput.replace(/\D/g, '').slice(0, 6).split('');
                while (digits.length < 6) digits.push('');
                $scope.codeDigits = digits;
              }
            });
          }, 50);
        }
      };

      $scope.getCode = function() { return $scope.codeDigits.join(''); };
      $scope.highlightCode = function(on) { /* visual feedback via CSS */ };

      // ── Шаг 2: Сбросить пароль ───────────────────────────────────────────
      $scope.resetPassword = function() {
        var code = $scope.getCode();
        if (code.length < 6 || !$scope.newPassword || $scope.newPassword.length < 6) return;

        $scope.loading = true;
        $scope.error = null;

        $http.post('/api/v1/auth/reset-password', {
          email: $scope.email,
          code: code,
          new_password: $scope.newPassword
        }).then(function() {
            $scope.loading = false;
            if (timerInterval) $interval.cancel(timerInterval);
            $scope.step = 3;
          })
          .catch(function(err) {
            $scope.loading = false;
            var detail = err.data && err.data.detail;
            if (err.status === 400) {
              $scope.error = detail || 'Неверный код. Проверьте и попробуйте снова.';
              // Очищаем ячейки при неверном коде
              $scope.codeDigits = ['', '', '', '', '', ''];
              setTimeout(function() {
                var el = document.getElementById('code-0');
                if (el) el.focus();
              }, 100);
            } else {
              $scope.error = detail || 'Ошибка сервера. Попробуйте позже.';
            }
          });
      };

      $scope.$on('$destroy', function() {
        if (timerInterval) $interval.cancel(timerInterval);
      });
    }
  ]);
