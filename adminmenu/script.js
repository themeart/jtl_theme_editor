var editor = CodeMirror.fromTextArea(document.getElementById('editor'), {
    mode: 'text/x-less',
    lineNumbers: true,
    lineWrapping: true,
    gutters: ['CodeMirror-linenumbers', 'theme-editor-fold-gutter'],
    extraKeys: {
        'Ctrl-F': function () { document.getElementById('code-search').focus(); },
        'Cmd-F': function () { document.getElementById('code-search').focus(); },
        'F3': function () { ThemeCompiler.searchNext(1); },
        'Shift-F3': function () { ThemeCompiler.searchNext(-1); }
    }
});

function enableSectionFolding(cm) {
    var gutter = 'theme-editor-fold-gutter',
        folded = new Map(),
        refreshTimer;

    function isCodeBrace(line, ch) {
        var type = cm.getTokenAt({line: line, ch: ch + 1}).type || '';
        return !/(comment|string)/.test(type);
    }

    function openingBrace(line) {
        var content = cm.getLine(line) || '',
            ch = content.indexOf('{');
        while (ch !== -1) {
            if (isCodeBrace(line, ch)) {
                return ch;
            }
            ch = content.indexOf('{', ch + 1);
        }
        return -1;
    }

    function matchingBrace(startLine, startCh) {
        var depth = 0, line, content, ch;
        for (line = startLine; line < cm.lineCount(); line++) {
            content = cm.getLine(line) || '';
            for (ch = line === startLine ? startCh : 0; ch < content.length; ch++) {
                if ((content[ch] === '{' || content[ch] === '}') && isCodeBrace(line, ch)) {
                    depth += content[ch] === '{' ? 1 : -1;
                    if (depth === 0) {
                        return {line: line, ch: ch};
                    }
                }
            }
        }
        return null;
    }

    function refreshGutter() {
        cm.clearGutter(gutter);
        for (var line = 0; line < cm.lineCount(); line++) {
            var open = openingBrace(line),
                content = cm.getLine(line) || '';
            if (open < 0 || content.indexOf('}', open + 1) !== -1) {
                continue;
            }
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'theme-editor-fold-button';
            button.textContent = folded.has(line) ? '▸' : '▾';
            button.setAttribute('aria-label', (folded.has(line) ? 'Abschnitt aufklappen' : 'Abschnitt zuklappen') + ', Zeile ' + (line + 1));
            (function (foldLine) {
                button.addEventListener('click', function (event) {
                    event.stopPropagation();
                    toggle(foldLine);
                });
            })(line);
            cm.setGutterMarker(line, gutter, button);
        }
    }

    function toggle(line) {
        var existing = folded.get(line);
        if (existing) {
            existing.clear();
            folded.delete(line);
        } else {
            var open = openingBrace(line),
                close = open < 0 ? null : matchingBrace(line, open);
            if (!close || close.line === line) {
                return;
            }
            var placeholder = document.createElement('span');
            placeholder.className = 'theme-editor-fold-placeholder';
            placeholder.textContent = ' … ';
            folded.set(line, cm.markText(
                {line: line, ch: open + 1},
                {line: close.line, ch: close.ch},
                {collapsed: true, replacedWith: placeholder, clearOnEnter: true}
            ));
        }
        refreshGutter();
    }

    cm.on('gutterClick', function (instance, line, clickedGutter) {
        if (clickedGutter === gutter) {
            toggle(line);
        }
    });
    cm.on('change', function () {
        folded.forEach(function (marker) { marker.clear(); });
        folded.clear();
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(refreshGutter, 100);
    });
    refreshGutter();
    return {
        expandAll: function () {
            folded.forEach(function (marker) { marker.clear(); });
            folded.clear();
            refreshGutter();
        }
    };
}

var Base64 = {
    _keyStr:         "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=", encode: function (e) {
        var t = "",
            n, r, i, s, o, u, a,
            f = 0;
        e     = Base64._utf8_encode(e);
        while (f < e.length) {
            n = e.charCodeAt(f++);
            r = e.charCodeAt(f++);
            i = e.charCodeAt(f++);
            s = n >> 2;
            o = (n & 3) << 4 | r >> 4;
            u = (r & 15) << 2 | i >> 6;
            a = i & 63;
            if (isNaN(r)) {
                u = a = 64
            } else if (isNaN(i)) {
                a = 64
            }
            t = t + this._keyStr.charAt(s) + this._keyStr.charAt(o) + this._keyStr.charAt(u) + this._keyStr.charAt(a)
        }
        return t
    }, decode:       function (e) {
        var t = "",
            n, r, i,
            s, o, u, a,
            f = 0;
        e     = e.replace(/[^A-Za-z0-9\+\/\=]/g, "");
        while (f < e.length) {
            s = this._keyStr.indexOf(e.charAt(f++));
            o = this._keyStr.indexOf(e.charAt(f++));
            u = this._keyStr.indexOf(e.charAt(f++));
            a = this._keyStr.indexOf(e.charAt(f++));
            n = s << 2 | o >> 4;
            r = (o & 15) << 4 | u >> 2;
            i = (u & 3) << 6 | a;
            t = t + String.fromCharCode(n);
            if (u != 64) {
                t = t + String.fromCharCode(r)
            }
            if (a != 64) {
                t = t + String.fromCharCode(i)
            }
        }
        t = Base64._utf8_decode(t);
        return t
    }, _utf8_encode: function (e) {
        e     = e.replace(/\r\n/g, "\n");
        var t = "";
        for (var n = 0; n < e.length; n++) {
            var r = e.charCodeAt(n);
            if (r < 128) {
                t += String.fromCharCode(r)
            } else if (r > 127 && r < 2048) {
                t += String.fromCharCode(r >> 6 | 192);
                t += String.fromCharCode(r & 63 | 128)
            } else {
                t += String.fromCharCode(r >> 12 | 224);
                t += String.fromCharCode(r >> 6 & 63 | 128);
                t += String.fromCharCode(r & 63 | 128)
            }
        }
        return t
    }, _utf8_decode: function (e) {
        var t = "",
            n = 0,
            r = c1 = c2 = 0;
        while (n < e.length) {
            r = e.charCodeAt(n);
            if (r < 128) {
                t += String.fromCharCode(r);
                n++
            } else if (r > 191 && r < 224) {
                c2 = e.charCodeAt(n + 1);
                t += String.fromCharCode((r & 31) << 6 | c2 & 63);
                n += 2
            } else {
                c2 = e.charCodeAt(n + 1);
                c3 = e.charCodeAt(n + 2);
                t += String.fromCharCode((r & 15) << 12 | (c2 & 63) << 6 | c3 & 63);
                n += 3
            }
        }
        return t
    }
};

var ThemeCompiler = new function () {
    var self = this;
    this.savedContent = '';
    this.searchMarkers = [];
    this.searchMatches = [];
    this.searchIndex = -1;
    this.searchTimer = null;
    this.searchActiveMarker = null;

    this.applyFileFilter = function () {
        $('#files > li').show();
        $('#files > li.not-available').toggle(!$('#editable-only').prop('checked'));
    };

    this.updateSearch = function (selectFirst) {
        if (self.searchActiveMarker) {
            self.searchActiveMarker.clear();
            self.searchActiveMarker = null;
        }
        self.searchMarkers.forEach(function (marker) { marker.clear(); });
        self.searchMarkers = [];
        self.searchMatches = [];
        self.searchIndex = -1;
        var term = $('#code-search').val().toLowerCase(),
            content = editor.getValue().toLowerCase(),
            offset = 0,
            found;
        if (!term) {
            $('#code-search-count').text('');
            return;
        }
        while ((found = content.indexOf(term, offset)) !== -1) {
            var from = editor.posFromIndex(found),
                to = editor.posFromIndex(found + term.length);
            self.searchMatches.push({from: from, to: to});
            self.searchMarkers.push(editor.markText(from, to, {className: 'theme-editor-search-match'}));
            offset = found + Math.max(term.length, 1);
        }
        $('#code-search-count').text(self.searchMatches.length ? self.searchMatches.length + ' Treffer' : '0 Treffer');
        if (selectFirst && self.searchMatches.length) {
            self.searchNext(0);
        }
    };

    this.searchNext = function (direction) {
        var count = self.searchMatches.length;
        if (!count) {
            $('#code-search').focus();
            return;
        }
        self.folding.expandAll();
        self.searchIndex = self.searchIndex < 0
            ? (direction < 0 ? count - 1 : 0)
            : (direction === 0 ? 0 : (self.searchIndex + direction + count) % count);
        var match = self.searchMatches[self.searchIndex];
        if (self.searchActiveMarker) {
            self.searchActiveMarker.clear();
        }
        self.searchActiveMarker = editor.markText(match.from, match.to, {className: 'theme-editor-search-current'});
        editor.setSelection(match.from, match.to);
        editor.scrollIntoView({from: match.from, to: match.to}, 80);
        $('#code-search-count').text((self.searchIndex + 1) + ' / ' + count);
    };
    this.hasUnsavedChanges = function () {
        return $('#files > li.selected').length > 0 && editor.getValue() !== self.savedContent;
    };

    this.updateEditorTheme = function () {
        var root = document.documentElement,
            automatic = root.classList.contains('theme-auto'),
            dark = root.classList.contains('theme-dark') ||
                (automatic && window.matchMedia('(prefers-color-scheme: dark)').matches);
        editor.setOption('theme', dark ? 'ayu-dark' : 'default');
    };

    this.setFileState = function (label, dirty) {
        $('#file-state').text(label).toggleClass('is-dirty', !!dirty);
    };

    this.pendingRequests = 0;
    this.setBusy = function (busy, label) {
        $('#jtl-template-editor').toggleClass('is-busy', busy);
        $('#editor-loading').prop('hidden', !busy);
        if (busy) {
            $('#editor-loading-text').text(label);
        }
        $('#theme, #editable-only, #refresh, #compile, #compilefile, #save, #reset, #dialog-action').prop('disabled', busy);
        editor.setOption('readOnly', busy);
    };

    this.compileWithSave = function (action, confirmSave) {
        var file = $('#files > li.selected').data('name'),
            compileData = action === 'compileFile' ? {file: file} : undefined;
        if (!self.hasUnsavedChanges()) {
            self.api(action, compileData);
            return;
        }
        if (confirmSave && !window.confirm('Ungespeicherte Änderungen jetzt speichern und anschließend kompilieren?')) {
            return;
        }
        self.api('save', {file: file, content: Base64.encode(editor.getValue())}).done(function (response) {
            if (response && response.fn === 'message' && response.data && response.data.type === 'success') {
                self.api(action, compileData);
            }
        });
    };

    this.alignWithSidebar = function () {
        var sidebar = document.getElementById('sidebar'),
            panel = document.getElementById('jtl-template-editor');
        if (!panel) {
            return;
        }
        panel.style.left = sidebar && window.innerWidth >= 992
            ? Math.max(0, sidebar.getBoundingClientRect().right) + 'px'
            : '0px';
        window.requestAnimationFrame(function () { editor.refresh(); });
    };

    this.init = function () {
        var panel = document.getElementById('jtl-template-editor'),
            sidebar = document.getElementById('sidebar');
        document.body.appendChild(panel);
        self.folding = enableSectionFolding(editor);
        self.alignWithSidebar();
        window.addEventListener('resize', self.alignWithSidebar);
        if (sidebar) {
            sidebar.addEventListener('transitionend', self.alignWithSidebar);
            if (window.ResizeObserver) {
                new ResizeObserver(self.alignWithSidebar).observe(sidebar);
            }
        }
        self.updateEditorTheme();
        document.addEventListener('colorThemeChanged', self.updateEditorTheme);
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', self.updateEditorTheme);
        }
        editor.on('change', function () {
            if ($('#files > li.selected').length) {
                self.setFileState(editor.getValue() === self.savedContent ? '✓ Gespeichert' : '● Ungespeicherte Änderungen', editor.getValue() !== self.savedContent);
            }
            window.clearTimeout(self.searchTimer);
            self.searchTimer = window.setTimeout(function () { self.updateSearch(false); }, 150);
        });
        window.addEventListener('beforeunload', function (event) {
            if (self.hasUnsavedChanges()) {
                event.preventDefault();
                event.returnValue = '';
            }
        });
        try {
            $('#editable-only').prop('checked', window.localStorage.getItem('jtl-theme-editor-only-editable') !== 'false');
        } catch (error) {
            $('#editable-only').prop('checked', true);
        }
        self.registerActions();
    };

    this.registerActions = function () {
        var previousTheme = $('#theme').val();
        $('#editable-only').on('change', function () {
            self.applyFileFilter();
            try {
                window.localStorage.setItem('jtl-theme-editor-only-editable', this.checked ? 'true' : 'false');
            } catch (error) {
                // The filter remains usable when browser storage is unavailable.
            }
        });
        $('#code-search').on('input', function () {
            self.updateSearch(true);
        }).on('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                self.searchNext(event.shiftKey ? -1 : 1);
            } else if (event.key === 'Escape') {
                $(this).val('');
                self.updateSearch(false);
                editor.focus();
            }
        });
        $('#code-search-prev').on('click', function () { self.searchNext(-1); });
        $('#code-search-next').on('click', function () { self.searchNext(1); });
        $('#minify').on('click', function () {
            self.api('minify');
        });

        $('#theme').change(function () {
            if (self.hasUnsavedChanges() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) {
                $('#theme').val(previousTheme);
                return;
            }
            previousTheme = $('#theme').val();
            editor.setValue('');

            $('#files').empty();
            $('#actions').hide();
            $('#compile').hide();
            $('#current-file').text('Datei auswählen');
            $('#file-kind').prop('hidden', true);
            self.setFileState('', false);

            self.api('changeTheme');
        });

        $('#refresh').on('click', function () {
            $('#theme').change();
        });

        $('#files')
            .on('click', 'a.add', function () {
                self.api('save', {file: $(this).data('name'), name: $(this).data('file')});
            })
            .on('click', 'a.remove', function () {
                var a = this;

                self.dialog({
                    msg: warningReset,
                    btn: actionReset,
                    fn:  function () {
                        self.api('reset', {file: $(a).data('name'), name: $(this).data('file')});
                    }
                });
            })
            .on('click', 'a.open', function () {
                if (self.hasUnsavedChanges() && !$(this).parent().hasClass('selected') &&
                    !window.confirm('Ungespeicherte Änderungen verwerfen?')) {
                    return false;
                }
                self.api('open', {file: $(this).data('name'), name: $(this).data('file')});
                return false;
            });

        $('#save').on('click', function () {
            self.api('save', {file: $('#files > li.selected').data('name'), content: Base64.encode(editor.getValue())});
        });

        $('#compilefile').on('click', function () {
            self.compileWithSave('compileFile', true);
        });

        $('#reset').on('click', function () {
            self.dialog({
                msg: warningReset,
                btn: actionReset,
                fn:  function () {
                    var selected = $('#files > li.selected');
                    self.api('reset', {file: selected.data('name'), name: selected.data('file')});
                }
            });
        });

        $('#compile').on('click', function () {
            var unsaved = self.hasUnsavedChanges();
            self.dialog({
                msg: warningCompile + (unsaved ? '<p>Ungespeicherte Änderungen werden zuerst gespeichert.</p>' : ''),
                btn: unsaved ? 'Speichern und kompilieren' : actionCompile,
                fn:  function () {
                    self.compileWithSave('compile', false);
                }
            });
        });

        self.switchSkins();
        //$('#switch-skins').change(function (e) {
        //  self.switchSkins();
        //});
    };

    this.dialog = function (options) {
        $('#dialog-content').html(options.msg);

        $('#dialog-action').html(options.btn).click(function () {
            options.fn();
            $('#dialog-action').off('click');
            $('#dialog').modal('hide');
        });

        $('#dialog').on('hide.bs.modal', function () {
            $('#dialog-action').off('click');
        }).modal('show');
    };

    this.api = function (action, data) {
        var labels = {
                changeTheme: 'Dateien werden geladen …',
                open: 'Datei wird geladen …',
                save: 'Datei wird gespeichert …',
                reset: 'Datei wird zurückgesetzt …',
                compileFile: 'Datei wird kompiliert …',
                compile: 'Theme wird kompiliert …',
                minify: 'JavaScript wird kompiliert …'
            },
            savedContent = action === 'save' && data && data.content !== undefined ? editor.getValue() : null;
        self.pendingRequests++;
        self.setBusy(true, labels[action] || 'Bitte warten …');
        return $.ajax({
            url: URL,
            method: 'POST',
            dataType: 'json',
            data: {
                action: action,
                theme_editor_api: 1,
                jtl_token: window.token,
                theme:  $('#theme').val(),
                template: $('#theme option:selected').data('template'),
                data:   data
            },
            success: function (response) {
                if (response && response.fn && typeof self[response.fn] === 'function') {
                    self[response.fn](response.data);
                    if (action === 'save' && response.data && response.data.type === 'success') {
                        self.savedContent = savedContent;
                        self.setFileState(editor.getValue() === self.savedContent ? '✓ Gespeichert' : '● Ungespeicherte Änderungen', editor.getValue() !== self.savedContent);
                    }
                }
            },
            error: function () {
                self.message({type: 'danger', msg: 'Die Anfrage ist fehlgeschlagen. Bitte Seite neu laden und erneut versuchen.'});
            },
            complete: function () {
                self.pendingRequests--;
                if (self.pendingRequests === 0) {
                    self.setBusy(false);
                }
            }
        });
    };

    this.isCustom = function (path, customs) {
        var i   = 0,
            max = customs.length;
        for (i; i < max; ++i) {
            if (path === customs[i].path) {
                return true;
            }
        }
        return false;
    };

    this.showFiles = function (data) {
        $.each(data.files, function (key, val) {
            var li = $('<li data-file="' + val.file + '" data-name="' + val.path + '"></li>');
            if (val.file === 'custom.css') {
                li.addClass('css-file');
            }

            if (!self.isCustom(val.path, data.customs)) {
                li.append('<span>' + val.file + '</span>');
                li.append('<a href="#" data-file="' + val.file + '" data-name="' + val.path + '" class="add"><span class="far fa-circle pull-right"></span></a>');
                li.addClass('not-available');
            } else {
                li.append('<a href="#" class="open" data-file="' + val.file + '" data-name="' + val.path + '">' + val.file + '</a>');
                li.append('<a href="#" class="remove" data-file="' + val.file + '" data-name="' + val.path + '"><span class="far fa-check-circle pull-right"></span></a>');
                li.addClass('available');
            }

            $('#files').append(li);
        });

        $('#compile').show();
        $('#refresh').show();
        self.applyFileFilter();
        var initial = $('#files > li.css-file a.open').first();
        if (!initial.length) {
            initial = $('#files > li.available a.open').first();
        }
        initial.trigger('click');
    };

    this.switchFileOptions = function (filePath, available, fileName) {
        var li = $('#files > li[data-name="' + filePath + '"]');
        li.empty();

        if (available) {
            li.append('<a href="#" class="open" data-file="' + fileName + '" data-name="' + filePath + '">' + fileName + '</a>');
            li.append('<a href="#" class="remove" data-file="' + fileName + '" data-name="' + filePath + '"><span class="far fa-check-circle pull-right"></span></a>');
            li.removeClass('not-available').addClass('available');
        } else {
            li.append('<span>' + fileName + '</span>');
            li.append('<a href="#"  data-file="' + fileName + '" data-name="' + filePath + '" class="add"><span class="far fa-circle pull-right"></span></a>');
            li.removeClass('available').addClass('not-available');
        }
        self.applyFileFilter();
    };

    this.disableFile = function (data) {
        if ($('#files > li[data-name="' + data.file + '"]').hasClass('selected')) {
            $('#files > li').removeClass('selected');
            editor.setValue('');
            $('#actions').hide();
        }
        self.switchFileOptions(data.file, false, data.name);
    };

    this.enableFile = function (data) {
        if ($('#files > li[data-name="' + data.file + '"]').hasClass('selected')) {
            $('#files > li').removeClass('selected');
            editor.setValue('');
            $('#actions').hide();
        }
        self.switchFileOptions(data.file, true, data.name);
        self.openFile(data);
    };

    this.openFile = function (data) {
        if ($('#files > li[data-name="' + data.file + '"]').hasClass('not-available')) {
            self.switchFileOptions(data.file, true, data.name);
        }

        $('#files > li').removeClass('selected');
        $('#files > li[data-name="' + data.file + '"]').addClass('selected');

        editor.setValue(Base64.decode(data.content));
        self.savedContent = editor.getValue();
        editor.setCursor(0, 0);
        editor.setOption('mode', /\.scss$/i.test(data.file) ? 'text/x-scss' : (/\.css$/i.test(data.file) ? 'text/css' : 'text/x-less'));

        $('#actions').show();
        $('#compilefile').toggle(!/\.css$/i.test(data.file));
        $('#current-file').text(data.name || data.file);
        $('#file-kind').text(/\.css$/i.test(data.file) ? 'Einfaches CSS' : 'Sass / Less').prop('hidden', false);
        self.setFileState('✓ Gespeichert', false);
    };

    this.message = function (data) {
        var delay = (data.type === 'danger') ? 10000 : 2000;
        $('#msg').clearQueue().hide().removeClass().addClass('alert alert-' + data.type).text(data.msg).fadeIn().delay(delay).fadeOut();
    };

    this.switchSkins = function () {
        var optAllButTheme = $('#theme option[value!=""]');
        optAllButTheme.show();
        $('#theme option').each(function () {
            $(this).show();
        });
    };

    $(function () {
        self.init();
    });
};
