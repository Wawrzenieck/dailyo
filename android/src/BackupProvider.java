package com.wawrzenieck.dailyo;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;
import java.util.regex.Pattern;

public final class BackupProvider extends ContentProvider {
    private static final Pattern TOKEN = Pattern.compile("[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}");
    private static final Pattern NAME = Pattern.compile("Dailyo-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json");

    static File backupFile(Context context, String token, String name) throws FileNotFoundException {
        if (!TOKEN.matcher(token).matches() || !NAME.matcher(name).matches()) throw new FileNotFoundException();
        return new File(new File(new File(context.getCacheDir(), "backups"), token), name);
    }

    private File resolve(Uri uri) throws FileNotFoundException {
        List<String> elements = uri.getPathSegments();
        if (elements.size() != 2) throw new FileNotFoundException();
        File file = backupFile(getContext(), elements.get(0), elements.get(1));
        if (!file.isFile()) throw new FileNotFoundException();
        return file;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "application/json"; }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        if (projection == null) projection = new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE };
        MatrixCursor cursor = new MatrixCursor(projection, 1);
        try {
            File file = resolve(uri);
            MatrixCursor.RowBuilder row = cursor.newRow();
            for (String column : projection) {
                if (OpenableColumns.DISPLAY_NAME.equals(column)) row.add(file.getName());
                else if (OpenableColumns.SIZE.equals(column)) row.add(file.length());
                else row.add(null);
            }
        } catch (FileNotFoundException ignored) {
            // Return an empty cursor for an expired grant or a file removed from the cache.
        }
        return cursor;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(resolve(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String selection, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { throw new UnsupportedOperationException(); }
}
